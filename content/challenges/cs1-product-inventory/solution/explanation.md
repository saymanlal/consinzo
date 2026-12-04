# Solution Walkthrough: Product Inventory

The reference implementation in `src/ProductInventory.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `p.exists`, `qty > 0`, and `p.stock >= qty` inside `purchase(sku, qty)`.
