const EMAIL =
  /^(?=.{6,254}$)(?=[^@]{1,64}@)[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i

const LINKS = [
  /[a-z]:\/\//i,
  /\bwww\.\S/i,
  /<a\s|\[url\b|\]\(\s*\S/i,
  /(?:^|[^@\w.-])(?!(?:asp\.net|socket\.io)\b)(?:[a-z0-9-]+\.)+(?:com|net|org|io|co|dev|xyz|biz|ru|cn|np|ly|ai)\b/i,
  /(?:^|[^@\w.-])(?:[a-z0-9-]+\.)+(?!(?:js|ts|jsx|tsx|css|html)\/)[a-z]{2,24}\/\S/i,
]

export const isEmail = (value: string) => EMAIL.test(value.trim())

export const hasLink = (value: string) => LINKS.some((pattern) => pattern.test(value))
