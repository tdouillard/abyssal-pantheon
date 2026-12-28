// Entry point: loads styles, validates content and starts the app.
import './styles/tokens.css';
import './styles/base.css';
import './styles/game.css';
import './styles/panels.css';
import './styles/screens.css';
import './styles/story.css';
import './styles/cabin.css';
import './styles/planner.css';
import './styles/log.css';
import './styles/reward.css';
import './styles/epilogue.css';
import './styles/bossIntro.css';
import '../vendor/hub-kit/elements/changelog.css';
import { createContent } from './data/content';
import { App } from './ui/app';
import { installFrames } from './ui/frameStyles';

const host = document.getElementById('app');
if (!host) throw new Error('#app element missing');
installFrames();

App.start(host, createContent()).catch((error: unknown) => {
  host.textContent = `Abyssal Pantheon failed to start: ${error instanceof Error ? error.message : String(error)}`;
  throw error;
});
