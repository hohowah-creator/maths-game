export const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

export const pick = values => values[Math.floor(Math.random() * values.length)];

export const shuffle = values => {
  const result = values.slice();
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = randInt(0, index);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
};
