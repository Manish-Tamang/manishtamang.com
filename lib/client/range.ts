export const setFill = (input: HTMLInputElement) => {
  const min = Number(input.min)
  input.style.setProperty("--fill", String((Number(input.value) - min) / (Number(input.max) - min)))
}
