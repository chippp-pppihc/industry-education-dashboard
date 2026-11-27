'use strict';
(() => {
  const routes = [
    ['data', 'dataLink', '数据输入'],
    ['features', 'featuresLink', '特征提取'],
    ['index', 'pairingLink', '供需配对'],
    ['gap', 'gapLink', '现状差距'],
    ['plan', 'planLink', '专业方案设计'],
    ['effect', 'effectLink', '效果验证'],
    ['risk', 'riskLink', '风险预测与应对']
  ];
  const header = document.querySelector('.site-header');
  if (!header) return;
  const query = new URLSearchParams(location.search);
  const page = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  const validRole = value => /^[a-z][a-z0-9_-]{0,40}$/.test(value || '');
  const validScenario = value => ['optimistic', 'base', 'pessimistic'].includes(value);
  let lastRole = 'software';
  let savedScenario = 'optimistic';
  try {
    const stored = sessionStorage.getItem('pipeline-role');
    if (validRole(stored) && stored !== 'overview') lastRole = stored;
    const scenario = sessionStorage.getItem('dashboard-scenario');
    if (validScenario(scenario)) savedScenario = scenario;
  } catch {}
  const context = {
    role: validRole(query.get('role')) ? query.get('role') : lastRole,
    scenario: validScenario(query.get('scenario')) ? query.get('scenario') : savedScenario,
    mode: 'rollout'
  };

  function update(next = {}) {
    if (validRole(next.role)) context.role = next.role;
    if (validScenario(next.scenario)) context.scenario = next.scenario;
    if (context.role !== 'overview') lastRole = context.role;
    try {
      sessionStorage.setItem('pipeline-role', lastRole);
      sessionStorage.setItem('dashboard-scenario', context.scenario);
    } catch {}
    for (const [file, id, label] of routes) {
      const link = document.getElementById(id);
      if (!link) continue;
      const scoped = file === 'effect' || file === 'risk';
      const params = new URLSearchParams({role: scoped ? context.role : lastRole});
      if (scoped) {
        params.set('scenario', context.scenario);
        params.set('mode', context.mode);
      }
      link.href = file + '.html?' + params;
      link.textContent = label;
      if (file === page) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    header.querySelector('.brand').href = 'data.html?role=' + encodeURIComponent(lastRole);
  }

  window.DashboardNav = Object.freeze({update});
  window.addEventListener('popstate', () => {
    const current = new URLSearchParams(location.search);
    update({role: current.get('role'), scenario: current.get('scenario')});
  });
  update();
})();
