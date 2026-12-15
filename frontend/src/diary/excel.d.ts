declare module '*excel.mjs' {
  export function workbook(rows:{name:string,grades:(number|null)[]}[]):Blob
}
