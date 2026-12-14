declare module 'virtual:reader' {
  export type Shape = {bins:Float32Array,ratio:number}
  export function mask(image:ImageData):Shape|null
  export function suggest(cell:Shape|null, examples:{mask:Shape,value:number}[]):number|null
  export function parseGrade(value:string):number|null
}
