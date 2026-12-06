import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// Exercise the same buttons as a user. Both dialogs are loaded lazily.
export async function verifySettings(app, address, projectId) {
  const {launch} = await import(pathToFileURL(path.join(app,'runtime/node_modules/openfilm/src/browser.mjs')));
  const browser = await launch();
  try {
    const page = await browser.newPage({locale:'zh-CN', viewport:{width:1440,height:900}});
    await page.goto(address);
    await page.locator('[data-block-id]').first().waitFor();
    const ids = await page.evaluate(async id => {
      const response = await fetch('/api/plugins');
      if (!response.ok) throw Error('Cannot read the installed workbenches');
      const {plugins} = await response.json();
      // Simulate an upgrade from a profile that last used Canvas.
      const oldCanvas = {id:'canvas',workbench:'canvas',on:true,kept:true,web:true};
      localStorage.setItem('openfilm.plugins',JSON.stringify([...plugins, oldCanvas]));
      localStorage.setItem('openfilm.workbenchStart','canvas');
      localStorage.setItem('openfilm.workModes','canvas');
      if (id) localStorage.setItem('openfilm.workbench:'+id,'canvas');
      return plugins.map(plugin=>plugin.id);
    },projectId);
    assert.ok(ids.includes('cut') && !ids.includes('canvas'));
    await page.reload();
    await page.locator('[data-block-id]').first().waitFor();
    await page.keyboard.press('Control+e');
    await page.keyboard.press('Alt+2');
    assert.equal(await page.locator('[data-workspace-kept="canvas"],[data-work-mode="canvas"],[data-workbench-tab="canvas"]').count(),0);
    await page.getByRole('button',{name:'切换项目',exact:true}).click();
    await page.getByRole('button',{name:'全部项目…',exact:true}).click();
    const projects = page.getByRole('dialog');
    await projects.locator('[data-start="new"]').waitFor();
    for (const start of ['folder','github']) {
      assert.ok(await projects.locator('[data-start="'+start+'"]').isEnabled());
    }
    assert.ok(await projects.locator('[data-projects-start="cut"]').isEnabled());
    assert.equal(await projects.locator('[data-projects-start="canvas"]').count(),0);
    assert.equal(await projects.locator('[data-projects-account],[data-projects-desktop],[data-projects-news],[data-projects-version]').count(),0);
    assert.doesNotMatch(await projects.locator('nav').innerText(),/openfilm|下载完整桌面版|社区/i);
    await page.keyboard.press('Escape');
    await page.locator('[data-plugin-settings="cut"]').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('键盘快捷键',{exact:true}).first().click();
    await dialog.getByText('XMfilm',{exact:true}).waitFor();
    assert.equal(await dialog.locator('[data-openfilm-settings]').count(),0);
    assert.doesNotMatch(await dialog.innerText(),/openfilm/i);
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'XMfilm 菜单'}).click();
    await page.getByRole('menuitem',{name:'设置',exact:true}).click();
    await dialog.getByText('XMfilm 0.1.3',{exact:true}).waitFor();
    assert.match(await dialog.innerText(),/XMfilm 界面使用的语言/);
    assert.match(await dialog.innerText(),/XMfilm 占用/);
    assert.equal(await dialog.getByRole('link',{name:'GitHub'}).getAttribute('href'),'https://github.com/springwinterwhy/XMfilm');
    assert.doesNotMatch(await dialog.innerText(),/openfilm/i);
    for (const name of ['开发者','服务']) {
      await dialog.getByRole('button',{name,exact:true}).click();
      await dialog.getByRole('heading',{name,exact:true}).first().waitFor();
      if (name==='服务') await dialog.locator('[data-services-more]').waitFor();
      assert.doesNotMatch(await dialog.innerText(),/openfilm/i);
    }
  } finally {
    await browser.close();
  }
}

