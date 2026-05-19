import { useCanvasStore } from '@/store/useCanvasStore';

export interface SavedProject {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  thumbnail?: string; // first generated image as thumbnail
  nodeData: Record<string, Record<string, any>>;
  generatedImages: Array<{
    id: string;
    url: string;
    productName: string;
    type: 'image' | 'video';
    createdAt: string;
  }>;
}

const STORAGE_KEY = 'fashion-ai-projects';

function getAll(): SavedProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAll(projects: SavedProject[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export function listProjects(): SavedProject[] {
  return getAll().sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function saveCurrentProject(name: string, existingId?: string): SavedProject {
  const store = useCanvasStore.getState();
  const projects = getAll();
  const now = new Date().toISOString();

  // Find thumbnail from first generated image
  const thumbnail = store.generatedImages.find(i => i.url.startsWith('data:'))?.url;

  if (existingId) {
    const idx = projects.findIndex(p => p.id === existingId);
    if (idx >= 0) {
      projects[idx] = {
        ...projects[idx],
        name,
        updatedAt: now,
        thumbnail: thumbnail || projects[idx].thumbnail,
        nodeData: { ...store.nodeData },
        generatedImages: [...store.generatedImages],
      };
      saveAll(projects);
      return projects[idx];
    }
  }

  const project: SavedProject = {
    id: crypto.randomUUID(),
    name,
    createdAt: now,
    updatedAt: now,
    thumbnail,
    nodeData: { ...store.nodeData },
    generatedImages: [...store.generatedImages],
  };

  projects.push(project);
  saveAll(projects);
  return project;
}

export function loadProject(projectId: string) {
  const projects = getAll();
  const project = projects.find(p => p.id === projectId);
  if (!project) throw new Error('Projeto não encontrado');

  const store = useCanvasStore.getState();

  // Restore all node data
  useCanvasStore.setState({
    nodeData: { ...project.nodeData },
    generatedImages: [...project.generatedImages],
  });

  return project;
}

/** Load only the avatar from a project (to reuse model with different products) */
export function loadAvatarFromProject(projectId: string) {
  const projects = getAll();
  const project = projects.find(p => p.id === projectId);
  if (!project) throw new Error('Projeto não encontrado');

  const avatarData = project.nodeData['avatar'];
  if (avatarData) {
    const store = useCanvasStore.getState();
    // Set each avatar field individually
    Object.entries(avatarData).forEach(([key, value]) => {
      store.setNodeData('avatar', key, value);
    });
  }

  return project;
}

export function deleteProject(projectId: string) {
  const projects = getAll().filter(p => p.id !== projectId);
  saveAll(projects);
}

export function duplicateProject(projectId: string): SavedProject | null {
  const projects = getAll();
  const project = projects.find(p => p.id === projectId);
  if (!project) return null;

  const copy: SavedProject = {
    ...project,
    id: crypto.randomUUID(),
    name: `${project.name} (cópia)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  projects.push(copy);
  saveAll(projects);
  return copy;
}
