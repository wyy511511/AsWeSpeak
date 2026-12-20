declare module '*.txt' {
  const value: string
  export default value
}

declare module '*.mjs' {
  export const DiagramError: any
  export const generateDiagram: any
  export const validateDiagramInput: any
  export const validSessionId: any
  export const applyPatch: any
  export const languages: Record<string, string>
  export const translateContent: any
}
