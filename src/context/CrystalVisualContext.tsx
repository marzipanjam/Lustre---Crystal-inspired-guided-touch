import { createContext, useContext } from 'react';
import { CrystalVisualStyle } from '../types';

export const CrystalVisualContext = createContext<CrystalVisualStyle>('wireframe');

export function useCrystalVisualStyle(): CrystalVisualStyle {
  return useContext(CrystalVisualContext);
}
