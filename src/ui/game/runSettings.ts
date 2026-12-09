// In-run Menu (resume, settings, abandon) and the settings overlay it opens. Changes apply live.
import { t } from '../../i18n';
import { button } from '../components/basic';
import { openModal, type ModalHandle } from '../components/overlay';
import type { AppContext } from '../context';
import { h } from '../dom';
import { settingsRows } from '../screens/settings';

/** Opens the settings overlay. `onBack` reopens the Menu. */
export function openRunSettings(ctx: AppContext, onBack: () => void): ModalHandle {
  const modal: ModalHandle = openModal({
    title: t('settings.title'),
    body: h('div', {}, ...settingsRows(ctx)),
    actions: [
      button(
        t('settings.back'),
        () => {
          modal.close();
          onBack();
        },
        { primary: true },
      ),
    ],
    onCancel: () => {
      modal.close();
      onBack();
    },
  });
  return modal;
}

/** Opens the in-run Menu. `abandon` ends the run as a defeat. */
export function openGameMenu(ctx: AppContext, abandon: () => void): void {
  const reopen = (): void => openGameMenu(ctx, abandon);
  const resume = button(t('menu.resume'), () => modal.close(), { primary: true });
  const settings = button(t('menu.settings'), () => {
    modal.close();
    openRunSettings(ctx, reopen);
  });
  const quit = button(t('menu.abandon'), () => {
    modal.close();
    abandon();
  });
  const modal = openModal({ title: t('hud.menu'), body: t('menu.abandonConfirm'), actions: [resume, settings, quit], stackedActions: true, compact: true, onCancel: () => modal.close() });
}
