# Immutable और Constant फ़ीस कॉन्फ़िगरेशन

## समस्या विवरण

`src/FeeConfig.sol` में `FeeConfig` लागू करें। कॉन्ट्रैक्ट एक ऐसी फ़ीस सेटिंग रखता है जो डिप्लॉयमेंट
के पूरे जीवनकाल तक तय रहती है। जो सीमाएँ हर डिप्लॉयमेंट के लिए एक जैसी हैं वे `constant` हैं;
डिप्लॉय करने वाले के चुने हुए मान constructor में जाँचे जाते हैं और `immutable` के रूप में स्टोर होते हैं।

## आवश्यक इंटरफ़ेस

```solidity
uint256 public constant BPS_DENOMINATOR = 10_000;
uint256 public constant MAX_FEE_BPS = 1_000;      // 10%
uint256 public constant LOCK_PERIOD = 7 days;

address public immutable treasury;
uint256 public immutable feeBps;
uint256 public immutable deployedAt;

error ZeroTreasury();
error FeeTooHigh(uint256 feeBps, uint256 maxFeeBps);

constructor(address treasury_, uint256 feeBps_);

function feeFor(uint256 amount) external view returns (uint256);
function netAmount(uint256 amount) external view returns (uint256);
function unlockTime() external view returns (uint256);
function isUnlocked() external view returns (bool);
```

## नियम

1. जब `treasury_ == address(0)` हो, तो constructor `ZeroTreasury()` के साथ revert करता है।
2. जब `feeBps_ > MAX_FEE_BPS` हो, तो constructor `FeeTooHigh(feeBps_, MAX_FEE_BPS)` के साथ revert करता है।
   ठीक `MAX_FEE_BPS` के बराबर फ़ीस की अनुमति है, और शून्य फ़ीस की भी। treasury की जाँच पहले
   चलती है।
3. `treasury` और `feeBps` में constructor के आर्ग्युमेंट रहते हैं। `deployedAt` निर्माण के समय का
   `block.timestamp` है।
4. `feeFor(amount)`, `amount * feeBps / BPS_DENOMINATOR` को नीचे की ओर राउंड करके लौटाता है।
5. `netAmount(amount)`, `amount - feeFor(amount)` लौटाता है, इसलिए फ़ीस और net का जोड़ हमेशा `amount` के बराबर होता है।
6. `unlockTime()`, `deployedAt + LOCK_PERIOD` लौटाता है।
7. `block.timestamp >= unlockTime()` होते ही `isUnlocked()`, `true` लौटाता है।

constant और तीनों immutable स्टार्टर में पहले से घोषित हैं। उनके नाम, टाइप या मान न बदलें।

## परीक्षण क्या जाँचते हैं

- constant और स्टोर किया गया कॉन्फ़िगरेशन।
- error के आर्ग्युमेंट सहित constructor के दोनों revert रास्ते, और फ़ीस के सीमांत मान।
- साधारण, बहुत छोटे और बहुत बड़े इनपुट के लिए फ़ीस और net राशियाँ।
- अनलॉक का समय और लॉक की सीमा।
