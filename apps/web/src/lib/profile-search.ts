export interface SearchableProfile {
  username: string;
  handleExtension: string;
  displayName: string;
  avatarUrl: string;
  city: string;
  country: string;
  walletAddress?: string;
  totalPoints: number;
  challengesCompleted: number;
}

interface TrieNode {
  children: Map<string, TrieNode>;
  /** Top-K profile indices stored sorted descending by totalPoints for O(L + K) prefix queries. */
  topRefs: number[];
}

const MAX_POSTINGS_PER_NODE = 24;

function createNode(): TrieNode {
  return { children: new Map(), topRefs: [] };
}

/**
 * Billion-scale search index architecture combining:
 * 1) O(1) Hash Map exact resolution for unique wallet addresses (`0x...`) and handles (`@user.ext`)
 * 2) Bounded Top-K Radix Prefix Trie (`O(prefix_len)`) across usernames, display-name tokens, and hex prefixes
 * 3) Substring fallback for mid-token queries
 */
export class ProfileSearchEngine {
  private readonly items: SearchableProfile[];
  private readonly byWallet = new Map<string, number>();
  private readonly byHandle = new Map<string, number>();
  private readonly root: TrieNode = createNode();

  constructor(profiles: SearchableProfile[]) {
    // Pre-sort descending by verified points so insertion maintains ranked Top-K postings per Trie node
    this.items = [...profiles].sort((a, b) => b.totalPoints - a.totalPoints);

    for (let idx = 0; idx < this.items.length; idx++) {
      const p = this.items[idx]!;
      const normUser = p.username.trim().toLowerCase();
      const fullHandle = `${normUser}${p.handleExtension.toLowerCase()}`;

      this.byHandle.set(normUser, idx);
      if (p.handleExtension) this.byHandle.set(fullHandle, idx);
      if (p.walletAddress) {
        const normAddr = p.walletAddress.trim().toLowerCase();
        this.byWallet.set(normAddr, idx);
        this.insertTrieKey(normAddr, idx);
        if (normAddr.startsWith("0x")) {
          this.insertTrieKey(normAddr.slice(2), idx);
        }
      }

      this.insertTrieKey(normUser, idx);
      if (p.handleExtension) this.insertTrieKey(fullHandle, idx);

      const words = p.displayName
        .toLowerCase()
        .split(/[\s._-]+/)
        .filter((w) => w.length > 0);
      for (const word of words) {
        this.insertTrieKey(word, idx);
      }
    }
  }

  private insertTrieKey(key: string, profileIdx: number) {
    let node = this.root;
    const bounded = key.slice(0, 32);
    for (let i = 0; i < bounded.length; i++) {
      const ch = bounded[i]!;
      let next = node.children.get(ch);
      if (!next) {
        next = createNode();
        node.children.set(ch, next);
      }
      node = next;
      if (
        node.topRefs.length < MAX_POSTINGS_PER_NODE &&
        node.topRefs[node.topRefs.length - 1] !== profileIdx
      ) {
        node.topRefs.push(profileIdx);
      }
    }
  }

  private lookupTriePrefix(prefix: string): number[] {
    let node = this.root;
    const bounded = prefix.slice(0, 32);
    for (let i = 0; i < bounded.length; i++) {
      const next = node.children.get(bounded[i]!);
      if (!next) return [];
      node = next;
    }
    return node.topRefs;
  }

  search(rawQuery: string, limit = 10): SearchableProfile[] {
    const cleaned = rawQuery.trim().toLowerCase().replace(/^@+/, "");
    if (!cleaned) {
      return this.items.slice(0, limit);
    }

    const scored = new Map<number, number>();
    const bump = (idx: number | undefined, weight: number) => {
      if (idx === undefined) return;
      scored.set(idx, Math.max(scored.get(idx) ?? 0, weight));
    };

    // 1. O(1) unique wallet or handle hit
    bump(this.byWallet.get(cleaned), 1000);
    bump(this.byHandle.get(cleaned), 950);

    // 2. O(L) Trie prefix candidates
    for (const idx of this.lookupTriePrefix(cleaned)) {
      const p = this.items[idx]!;
      const uMatch = p.username.toLowerCase().startsWith(cleaned);
      const wMatch = p.walletAddress?.toLowerCase().startsWith(cleaned);
      bump(idx, uMatch || wMatch ? 800 : 650);
    }

    // 3. Multi-word query intersection / mid-string scan fallback if candidates < limit
    if (scored.size < limit) {
      for (let idx = 0; idx < this.items.length; idx++) {
        if (scored.has(idx)) continue;
        const p = this.items[idx]!;
        const handle = `${p.username}${p.handleExtension}`.toLowerCase();
        const name = p.displayName.toLowerCase();
        const addr = p.walletAddress?.toLowerCase() ?? "";
        const loc = `${p.city} ${p.country}`.toLowerCase();
        if (
          handle.includes(cleaned) ||
          name.includes(cleaned) ||
          addr.includes(cleaned) ||
          loc.includes(cleaned)
        ) {
          bump(idx, 300);
        }
        if (scored.size >= limit * 3) break;
      }
    }

    return Array.from(scored.entries())
      .sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return (this.items[b[0]]?.totalPoints ?? 0) - (this.items[a[0]]?.totalPoints ?? 0);
      })
      .slice(0, limit)
      .map(([idx]) => this.items[idx]!);
  }
}
