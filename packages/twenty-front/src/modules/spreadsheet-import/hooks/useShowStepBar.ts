import { spreadsheetImportDialogState } from '@/spreadsheet-import/states/spreadsheetImportDialogState';
import { useCallback } from 'react';
import { useStore } from 'jotai';

export const useShowStepBar = () => {
  const store = useStore();
  const showStepBar = useCallback(() => {
    const isStepBarVisible = store.get(
      spreadsheetImportDialogState.atom,
    ).isStepBarVisible;

    if (!isStepBarVisible) {
      store.set(spreadsheetImportDialogState.atom, (state) => ({
        ...state,
        isStepBarVisible: true,
      }));
    }
  }, [store]);

  return showStepBar;
};
