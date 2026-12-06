import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// Exercise the same buttons as a user. Both dialogs are loaded lazily.
export async function verifySettings(app, address) {
  const {launch} = await import(pathToFileURL(path.join(app,'runtime/node_modules/openfilm/src/browser.mjs')));
  const browser = await launch();
  try {
    const page = await browser.newPage({locale:'zh-CN', viewport:{width:1440,height:900}});
    await page.goto(address);
    await page.locator('[data-plugin-settings="cut"]').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('键盘快捷键',{exact:true}).first().click();
    await dialog.getByText('XMfilm',{exact:true}).waitFor();
    assert.equal(await dialog.locator('[data-openfilm-settings]').count(),0);
    assert.doesNotMatch(await dialog.innerText(),/openfilm/i);
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'XMfilm 菜单'}).click();
    await page.getByRole('menuitem',{name:'设置',exact:true}).click();
    await dialog.getByText('XMfilm 0.1.1',{exact:true}).waitFor();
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

