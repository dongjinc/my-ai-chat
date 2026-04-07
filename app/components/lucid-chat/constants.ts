export interface ChatSession {
  id: string;
  title: string;
  messages: any[];
  createdAt: number;
  updatedAt: number;
}

export const colors = {
  primary: "#4a40e0",
  "primary-container": "#9795ff",
  "on-primary": "#f4f1ff",
  secondary: "#4647d3",
  "secondary-container": "#cdcdff",
  "on-secondary-container": "#2f2ebf",
  tertiary: "#006576",
  "tertiary-container": "#53ddfc",
  "tertiary-fixed-dim": "#40ceed",
  "on-tertiary": "#def7ff",
  surface: "#f5f7f9",
  "surface-container-low": "#eef1f3",
  "surface-container-high": "#dfe3e6",
  "surface-container-lowest": "#ffffff",
  "surface-variant": "#d9dde0",
  "on-surface": "#2c2f31",
  "on-surface-variant": "#595c5e",
  outline: "#747779",
  "outline-variant": "#abadaf",
  error: "#b41340",
};
