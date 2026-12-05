export interface ScriptNotification {
  id: number;
  title: string;
  text: string;
}

export type ScriptId = 'disasters' | 'pressure' | 'tau';

export type UiTheme = 'christmas' | 'classic';
