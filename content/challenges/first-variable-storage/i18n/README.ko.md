# 첫 번째 변수 저장하고 업데이트하기

**상태 변수**는 컨트랙트 저장소에 영구적으로 남는 데이터입니다. 함수가 끝나자마자 사라지는 함수 안의 지역 변수와 달리, 상태 변수는 트랜잭션이 바뀌어도 계속 유지됩니다.

## 구현할 내용

`src/NumberBox.sol`에 `NumberBox`를 구현하세요.

1. `constructor(uint256 initialValue)` — `initialValue`를 `storedValue`에 저장합니다.
2. `getNumber() external view returns (uint256)` — 현재 `storedValue`를 반환합니다.
3. `setNumber(uint256 nextValue) external` — `storedValue`를 `nextValue`로 업데이트하고 `NumberUpdated(nextValue)`를 발생시킵니다.
4. `clear() external` — `storedValue`를 `0`으로 초기화하고 `NumberUpdated(0)`을 발생시킵니다.
