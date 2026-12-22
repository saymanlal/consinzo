# अपना पहला वेरिएबल स्टोर और अपडेट करें

**स्टेट वेरिएबल** वह डेटा है जो कॉन्ट्रैक्ट के स्टोरेज में स्थायी रूप से रहता है। फ़ंक्शन के अंदर का लोकल वेरिएबल फ़ंक्शन के खत्म होते ही गायब हो जाता है, जबकि स्टेट वेरिएबल एक ट्रांज़ैक्शन से दूसरे ट्रांज़ैक्शन तक बना रहता है।

## आप क्या बनाएँगे

`src/NumberBox.sol` में `NumberBox` लागू करें:

1. `constructor(uint256 initialValue)` — `initialValue` को `storedValue` में स्टोर करता है।
2. `getNumber() external view returns (uint256)` — मौजूदा `storedValue` लौटाता है।
3. `setNumber(uint256 nextValue) external` — `storedValue` को `nextValue` पर अपडेट करता है और `NumberUpdated(nextValue)` emit करता है।
4. `clear() external` — `storedValue` को `0` पर रीसेट करता है और `NumberUpdated(0)` emit करता है।
