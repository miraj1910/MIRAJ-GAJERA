export type Project = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  images: string[];
  techStack: string[];
  features: string[];
  liveUrl: string;
  githubUrl?: string;
  createdAt: string;
  updatedAt: string;
};

export type ProjectInput = {
  slug?: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  images?: string[];
  /**
   * When present on an update, replaces the retained image set instead of
   * appending. Only URLs already attached to the project are kept.
   */
  retainedImages?: string[];
  techStack: string[];
  features: string[];
  liveUrl: string;
  githubUrl?: string;
};
