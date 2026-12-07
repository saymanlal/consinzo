import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "mod-defi-amm-vaults": [
    {
      title: "Constant-product invariant and swap fee math",
      explain: [
        "An automated market maker (AMM) is a contract that trades two tokens against a shared pool instead of matching buyers with sellers. The pool holds a reserve of each token. The constant-product rule says that reserve x times reserve y must not go down after a swap.",
        "A trader adds some of one token and takes out some of the other. The output is whatever keeps the product unchanged, so bigger trades get a worse price. A fee is taken from the input before the formula is applied. The fee stays in the pool, so the product grows slightly with each trade and liquidity providers earn it.",
      ],
      example: {
        lang: "Solidity",
        code: `// 0.3% fee: 997 of every 1000 input units count toward the swap.
function getAmountOut(uint256 amountIn, uint256 reserveIn, uint256 reserveOut)
    public
    pure
    returns (uint256)
{
    uint256 amountInWithFee = amountIn * 997;
    uint256 numerator = amountInWithFee * reserveOut;
    uint256 denominator = reserveIn * 1000 + amountInWithFee;
    return numerator / denominator; // rounds down, in the pool's favor
}`,
        caption: "The output amount for a swap in a constant-product pool with a 0.3% fee.",
      },
      keyPoints: [
        "A swap must leave the product of the reserves equal or higher.",
        "The fee is taken from the input and stays in the pool.",
        "Round the output down so rounding never favors the trader.",
      ],
    },
    {
      title: "ERC-4626 first-depositor inflation defense",
      explain: [
        "ERC-4626 is the standard for vaults that take one token, called the asset, and give back shares. Shares minted equal the deposit times total shares divided by total assets, rounded down.",
        "The first depositor can abuse that rounding. They deposit one unit to get one share, then send a large amount of the asset straight to the vault. Now one share is worth a lot. The next user's deposit rounds down to zero shares, and the attacker's single share claims their money.",
        "Common defenses: add virtual shares and assets to the formula so the price cannot be pushed that far, and revert when a deposit would mint zero shares.",
      ],
      example: {
        lang: "Solidity",
        code: `uint256 private constant VIRTUAL_SHARES = 1e3;
uint256 private constant VIRTUAL_ASSETS = 1;

function convertToShares(uint256 assets) public view returns (uint256) {
    return (assets * (totalSupply + VIRTUAL_SHARES)) / (totalAssets() + VIRTUAL_ASSETS);
}

function deposit(uint256 assets, address receiver) external returns (uint256 shares) {
    shares = convertToShares(assets); // rounds down
    if (shares == 0) revert ZeroShares();
    asset.transferFrom(msg.sender, address(this), assets);
    _mint(receiver, shares);
}`,
        caption: "Virtual shares and a zero-share check make the donation attack unprofitable.",
      },
      keyPoints: [
        "An empty vault lets the first depositor inflate the share price by donating.",
        "Virtual shares and assets blunt the attack; a zero-share check stops silent loss.",
        "Round shares down on deposit and up on withdrawal, in the vault's favor.",
      ],
    },
  ],
  "mod-defi-auctions-flash": [
    {
      title: "Linear price decay & excess ETH refund",
      explain: [
        "A Dutch auction starts at a high price and lowers it over time. The first buyer willing to pay the current price wins. With linear decay the price falls by the same amount every second, from a start price to a floor price over a fixed duration, and stays at the floor afterwards.",
        "The price keeps moving while a buyer's transaction waits to be included, so buyers often send more ETH than needed. The contract must work out the price at the moment of purchase, keep exactly that, and refund the rest. Update the auction's state before sending the refund so the buyer cannot call back in and buy twice.",
      ],
      example: {
        lang: "Solidity",
        code: `function currentPrice() public view returns (uint256) {
    uint256 elapsed = block.timestamp - startTime;
    if (elapsed >= duration) return floorPrice;
    return startPrice - ((startPrice - floorPrice) * elapsed) / duration;
}

function buy() external payable {
    if (sold) revert AlreadySold();
    uint256 price = currentPrice();
    if (msg.value < price) revert InsufficientPayment();
    sold = true;
    (bool ok, ) = msg.sender.call{value: msg.value - price}("");
    if (!ok) revert RefundFailed();
}`,
        caption: "The price falls in a straight line to the floor and the buyer gets back anything paid above it.",
      },
      keyPoints: [
        "Linear decay lowers the price by a fixed amount per second down to a floor.",
        "Charge the price at purchase time and refund the excess.",
        "Mark the item sold before sending ETH out.",
      ],
    },
    {
      title: "EIP-3156 callback magic return value & principal+fee check",
      explain: [
        "A flash loan lends tokens with no collateral, on the condition that they are repaid within the same transaction. If repayment fails the whole transaction reverts, so the lender cannot lose the principal. EIP-3156 is the standard interface for this.",
        "The lender sends the tokens, then calls onFlashLoan on the borrower contract. The borrower does its work and must return a fixed value, the hash of a known string. This magic value proves the receiver really implements the flash loan interface. The lender then takes back the principal plus the fee and checks that its balance went up by at least the fee.",
      ],
      example: {
        lang: "Solidity",
        code: `bytes32 constant CALLBACK_SUCCESS = keccak256("ERC3156FlashBorrower.onFlashLoan");

function flashLoan(IERC3156FlashBorrower receiver, address token, uint256 amount, bytes calldata data)
    external returns (bool)
{
    uint256 fee = flashFee(token, amount);
    uint256 balanceBefore = IERC20(token).balanceOf(address(this));
    IERC20(token).transfer(address(receiver), amount);
    if (receiver.onFlashLoan(msg.sender, token, amount, fee, data) != CALLBACK_SUCCESS)
        revert CallbackFailed();
    IERC20(token).transferFrom(address(receiver), address(this), amount + fee);
    if (IERC20(token).balanceOf(address(this)) < balanceBefore + fee) revert NotRepaid();
    return true;
}`,
        caption: "The lender checks the callback's return value and then confirms principal plus fee came back.",
      },
      keyPoints: [
        "A flash loan must be repaid in the same transaction or everything reverts.",
        "The borrower must return the EIP-3156 magic value from onFlashLoan.",
        "The lender verifies its balance grew by at least the fee.",
      ],
    },
  ],
};
