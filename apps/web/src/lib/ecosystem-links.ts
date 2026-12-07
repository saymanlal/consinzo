import type { EcosystemRecord } from "@consinzo/ecosystem-registry";

/** Each network's own public site, opened when a visitor clicks its logo. */
export const ECOSYSTEM_OFFICIAL_SITES: Record<EcosystemRecord["id"], string> = {
  "ethereum-evm": "https://ethereum.org",
  bnb: "https://www.bnbchain.org",
  base: "https://www.base.org",
  arbitrum: "https://arbitrum.io",
  tron: "https://tron.network",
  solana: "https://solana.com",
  stellar: "https://stellar.org",
  sui: "https://sui.io",
  aptos: "https://aptosfoundation.org",
  starknet: "https://www.starknet.io",
  cardano: "https://cardano.org",
  near: "https://near.org",
  cosmos: "https://cosmos.network",
  algorand: "https://algorand.co",
  tezos: "https://tezos.com",
};

/** Logo tile served from /public/ecosystems. The marks belong to their respective networks. */
export function ecosystemLogoPath(id: string): string {
  return `/ecosystems/${id}.svg`;
}
