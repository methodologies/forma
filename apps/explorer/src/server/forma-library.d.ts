declare module '@forma/library' {
  export function projectBoundary(from: string, project?: string): string;
  export function readProject(root: string): { generation: string };
  export function projectReader(): (root: string, area?: string, kept?: string[]) => { generation: string };
}
