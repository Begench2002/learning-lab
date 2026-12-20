import { computerArchitectureWorkspace } from './computer-architecture.js';
import { sanskritWorkspace } from './sanskrit.js';
import type { Workspace } from '../types.js';

export { computerArchitectureWorkspace, sanskritWorkspace };

export const sampleWorkspaces: Workspace[] = [
  computerArchitectureWorkspace,
  sanskritWorkspace,
];

export function getSampleWorkspace(id: string): Workspace | undefined {
  return sampleWorkspaces.find((workspace) => workspace.id === id);
}
