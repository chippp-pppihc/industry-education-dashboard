'use strict';
(() => {
  const wrap = document.querySelector('body > .wrap');
  const intro = wrap?.querySelector(':scope > .intro');
  if (!intro || wrap.querySelector('.page-workspace')) return;
  const children = [...wrap.children];
  const toolbar = document.createElement('section');
  toolbar.className = 'page-toolbar';
  toolbar.setAttribute('aria-label', '页面操作');
  const workspace = document.createElement('div');
  workspace.className = 'page-workspace';
  workspace.setAttribute('role', 'region');
  workspace.setAttribute('aria-label', '分析内容');
  workspace.tabIndex = 0;
  intro.after(toolbar, workspace);

  for (const child of children) {
    if (child === intro || child.matches('header, footer, script, .sr-only')) continue;
    if (child.matches('.scope-row, .plan-role-row, .context-controls, .data-scope')) toolbar.append(child);
    else workspace.append(child);
  }
  const controls = workspace.querySelector('.controls');
  if (controls) toolbar.append(controls);
  const sourceProgress = workspace.querySelector('#loadTrack');
  if (sourceProgress) toolbar.append(sourceProgress);
  const pairingHeading = workspace.querySelector('.board > .board-top');
  if (pairingHeading) toolbar.append(pairingHeading);
})();
