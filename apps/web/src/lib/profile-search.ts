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

/** Subsequence + bounded edit-similarity score (0..1) for close handle/name reference suggestions. */
function similarityScore(query: string, candidate: string): number {
  if (!query || !candidate) return 0;
  if (candidate === query) return 1;
  if (candidate.startsWith(query)) return 0.92;
  if (candidate.includes(query)) return 0.78;

  // Ordered subsequence match (e.g. "saymn" -> "saymanlal" or "sayman")
  let qi = 0;
  for (let ci = 0; ci < candidate.length && qi < query.length; ci++) {
    if (candidate[ci] === query[qi]) qi++;
  }
  if (qi === query.length && query.length >= 2) {
    const startBonus = candidate.startsWith(query.slice(0, 2)) ? 0.14 : 0;
    return 0.38 + startBonus + 0.3 * (query.length / Math.max(candidate.length, 1));
  }

  // Fast character-bigram Dice similarity for typo tolerance (e.g. "saymn" -> "sayman")
  if (query.length < 2 || candidate.length < 2) return 0;
  const bigrams = new Map<string, number>();
  for (let i = 0; i < query.length - 1; i++) {
    const bg = query.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) ?? 0) + 1);
  }
  let overlap = 0;
  for (let i = 0; i < candidate.length - 1; i++) {
    const bg = candidate.slice(i, i + 2);
    const cnt = bigrams.get(bg) ?? 0;
    if (cnt > 0) {
      overlap++;
      bigrams.set(bg, cnt - 1);
    }
  }
  const dice = (2 * overlap) / (query.length - 1 + (candidate.length - 1));
  return dice >= 0.35 ? dice * 0.65 : 0;
}

/**
 * Billion-scale search index architecture combining:
 * 1) O(1) Hash Map exact resolution for unique wallet addresses (`0x...`) and handles (`user` / `user.ext`, `@` optional)
 * 2) Bounded Top-K Radix Prefix Trie (`O(prefix_len)`) across usernames, full `handle.ext`, display-name tokens, and compact names
 * 3) Ranked substring + subsequence/Dice close-reference matching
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
      const normExt = p.handleExtension.trim().toLowerCase();
      const fullHandle = `${normUser}${normExt}`;
      const compactName = p.displayName.toLowerCase().replace(/\s+/g, "");

      this.byHandle.set(normUser, idx);
      if (normExt) this.byHandle.set(fullHandle, idx);
      if (p.walletAddress) {
        const normAddr = p.walletAddress.trim().toLowerCase();
        this.byWallet.set(normAddr, idx);
        this.insertTrieKey(normAddr, idx);
        if (normAddr.startsWith("0x")) {
          this.insertTrieKey(normAddr.slice(2), idx);
        }
      }

      this.insertTrieKey(normUser, idx);
      if (normExt) {
        this.insertTrieKey(fullHandle, idx);
        this.insertTrieKey(normExt, idx);
      }
      if (compactName) {
        this.insertTrieKey(compactName, idx);
      }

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
    const bounded = key.slice(0, 40);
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
    const bounded = prefix.slice(0, 40);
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

    const compact = cleaned.replace(/\s+/g, "");
    const dotIdx = cleaned.indexOf(".");
    const baseQuery = dotIdx > 0 ? cleaned.slice(0, dotIdx) : "";
    const extQuery = dotIdx >= 0 ? cleaned.slice(dotIdx) : "";
    const queryWords = cleaned.split(/\s+/).filter((w) => w.length > 0);

    const scored = new Map<number, number>();
    const bump = (idx: number | undefined, weight: number) => {
      if (idx === undefined) return;
      scored.set(idx, Math.max(scored.get(idx) ?? 0, weight));
    };

    // 1. O(1) unique wallet, username, or handle.ext exact resolution (without requiring @)
    bump(this.byWallet.get(cleaned), 1200);
    bump(this.byHandle.get(cleaned), 1150);
    bump(this.byHandle.get(compact), 1100);
    if (baseQuery) bump(this.byHandle.get(baseQuery), 980);

    // 2. O(L) Trie prefix candidates across handle, compact name, base handle, and each word
    const trieQueries = new Set<string>([cleaned, compact]);
    if (baseQuery) trieQueries.add(baseQuery);
    for (const w of queryWords) {
      if (w.length >= 2) trieQueries.add(w);
    }

    for (const q of trieQueries) {
      for (const idx of this.lookupTriePrefix(q)) {
        const p = this.items[idx]!;
        const normUser = p.username.toLowerCase();
        const normExt = p.handleExtension.toLowerCase();
        const fullHandle = `${normUser}${normExt}`;
        const normName = p.displayName.toLowerCase();
        const compactName = normName.replace(/\s+/g, "");

        if (fullHandle === cleaned) {
          bump(idx, 1150);
        } else if (fullHandle.startsWith(cleaned)) {
          bump(idx, 940);
        } else if (normUser.startsWith(cleaned) || normUser.startsWith(compact)) {
          bump(idx, 900);
        } else if (baseQuery && normUser === baseQuery && normExt.startsWith(extQuery)) {
          bump(idx, 1050);
        } else if (baseQuery && normUser.startsWith(baseQuery)) {
          bump(idx, 820);
        } else if (normName.startsWith(cleaned) || compactName.startsWith(compact)) {
          bump(idx, 780);
        } else if (p.walletAddress?.toLowerCase().startsWith(cleaned)) {
          bump(idx, 860);
        } else {
          bump(idx, 680);
        }
      }
    }

    // 3. Ranked substring, multi-word, handle+extension & fuzzy reference scan
    for (let idx = 0; idx < this.items.length; idx++) {
      const p = this.items[idx]!;
      const normUser = p.username.toLowerCase();
      const normExt = p.handleExtension.toLowerCase();
      const fullHandle = `${normUser}${normExt}`;
      const normName = p.displayName.toLowerCase();
      const compactName = normName.replace(/\s+/g, "");
      const addr = p.walletAddress?.toLowerCase() ?? "";
      const loc = `${p.city} ${p.country}`.toLowerCase();

      if (baseQuery && normUser.includes(baseQuery) && (!extQuery || normExt.startsWith(extQuery))) {
        bump(idx, normUser === baseQuery ? 960 : 720);
        continue;
      }

      if (
        fullHandle.includes(cleaned) ||
        normUser.includes(compact) ||
        compactName.includes(compact) ||
        normName.includes(cleaned) ||
        addr.includes(cleaned) ||
        loc.includes(cleaned)
      ) {
        bump(idx, 520);
        continue;
      }

      // Close reference matching (subsequence + bigram Dice similarity across handle, words & displayName)
      const nameWords = normName.split(/[\s._-]+/).filter(Boolean);
      const bestWordSim = nameWords.reduce(
        (best, w) => Math.max(best, similarityScore(baseQuery || compact, w)),
        0
      );
      const sim = Math.max(
        similarityScore(compact, fullHandle),
        similarityScore(compact, normUser),
        baseQuery ? similarityScore(baseQuery, normUser) : 0,
        similarityScore(compact, compactName),
        similarityScore(cleaned, normName),
        bestWordSim
      );
      if (sim > 0.32) {
        bump(idx, Math.round(sim * 420));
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
