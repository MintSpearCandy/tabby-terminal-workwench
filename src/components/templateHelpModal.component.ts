import { Component, EventEmitter, Output } from '@angular/core'

// Code samples live in component constants and are bound via [textContent]:
// literal {{...}} inside the template itself would be parsed as Angular
// interpolation and break JIT compilation.
const SAMPLE_PARAM = 'ping {{ip}} -n 4\nssh {{user}}@{{ip}}'
const SAMPLE_DELAY = 'adb reboot bootloader\n{{delay:3000}}\nfastboot devices'
const SAMPLE_FILE = 'fastboot flash boot {{file:boot}}\necho 刷入 {{js: files.boot.name}}（{{js: files.boot.sizeMB}}MB）'
const SAMPLE_JS = [
    "adb -s {{js: const m = session.lines.find(l => /\\tdevice$/.test(l)); return m ? m.split('\\t')[0] : '未检测到设备'}} shell",
    '',
    'echo build {{js: new Date(now - 864e5).toISOString().slice(0,10)}}-release',
    '',
    "{{js: clipboardText.split(/\\r?\\n/).filter(l => l.trim()).map(l => 'ping ' + l.trim()).join('\\n')}}",
    '',
    'echo 开始 {{js: now.toISOString().slice(11,19)}}',
    "{{js: '{{delay:1500}}'}}",
    'echo 延时结束（JS 生成的延时同样生效）',
].join('\n')

/**
 * Template-syntax reference opened from the button editor (the entry link
 * sits where the old one-line hint used to be).  Pure static content;
 * closes via `done`, destroyed by the caller.
 */
@Component({
    selector: 'twx-template-help-modal',
    template: `
        <div class="twx-modal-backdrop" (pointerdown)="backdrop($event)">
            <div class="twx-modal twx-help" role="dialog" aria-modal="true" (keydown.escape)="close()">
                <header class="twx-modal-header">
                    <strong>模板语法说明</strong>
                    <button type="button" class="twx-btn twx-icon-btn" title="关闭" (click)="close()">×</button>
                </header>
                <div class="twx-modal-body">

                    <h5>参数 <code>{{ '{{名称}}' }}</code></h5>
                    <p>
                        执行前弹出一个收集窗，把值填进去后再渲染命令。同名参数只问一次、多处复用同值；
                        上次输入会被记住作为默认值。参数名可用字母、数字、下划线和连字符。
                    </p>
                    <pre class="twx-help-code" [textContent]="sampleParam"></pre>
                    <p class="twx-help-note">上面只会弹两个输入框（ip、user），第一行的 ip 与第二行共用。</p>

                    <h5>延时 <code>{{ '{{delay:毫秒}}' }}</code></h5>
                    <p>
                        独占一行的等待步骤：直接执行（发送并回车）模式下，序列发送到此行时停顿指定时长再继续。
                        支持秒写法 <code>{{ '{{delay:2s}}' }}</code>；上限 60 秒。仅填充 / 复制模式下此行会被忽略。
                    </p>
                    <pre class="twx-help-code" [textContent]="sampleDelay"></pre>

                    <h5>文件 <code>{{ '{{file}}' }}</code> / <code>{{ '{{file:名称}}' }}</code></h5>
                    <p>
                        执行时在收集窗中出现一个文件块：点击调用系统文件选择框，或直接把文件（乃至从资源管理器拖出的路径）拖进去。
                        标签最终渲染为所选文件的绝对路径；命名块还会把文件对象交给 JS 块（<code>files.名称</code>）。
                    </p>
                    <pre class="twx-help-code" [textContent]="sampleFile"></pre>
                    <table class="twx-help-table">
                        <tr><td><code>name / stem / ext</code></td><td>文件名 / 去扩展名 / 扩展名（小写）</td></tr>
                        <tr><td><code>path / dir</code></td><td>绝对路径 / 所在目录</td></tr>
                        <tr><td><code>size / sizeMB / mtime</code></td><td>字节数 / MB（两位小数）/ 修改时间（ISO）</td></tr>
                        <tr><td><code>text</code></td><td>文件内容（首次访问时读取，上限 256KB）</td></tr>
                    </table>

                    <h5>JS 块 <code>{{ '{{js: 表达式}}' }}</code></h5>
                    <p>
                        执行瞬间在本机沙箱求值，结果作为文本嵌入命令。单个表达式直接写；
                        含 <code>return</code> / <code>const</code> / <code>if</code> 等语句时按函数体执行（自己 return）。
                        可跨行；沙箱带 500ms 超时，求值失败会中止执行（不会把未解析的标签发进终端）。
                    </p>
                    <table class="twx-help-table">
                        <tr><td><code>params</code></td><td>已收集的参数值（对象）</td></tr>
                        <tr><td><code>files</code></td><td>已选择的文件对象（按命名块键取）</td></tr>
                        <tr><td><code>clipboardText</code></td><td>求值前一刻的剪贴板文本</td></tr>
                        <tr><td><code>session</code></td><td>目标会话：type / title / host / port / username / devicePath / baudRate，以及 <code>output</code> 与 <code>lines</code>（终端最近 50 行纯文本快照——可直接解析设备输出）</td></tr>
                        <tr><td><code>now / os</code></td><td>执行时刻的 Date / 平台（win32、darwin、linux）</td></tr>
                    </table>
                    <pre class="twx-help-code" [textContent]="sampleJs"></pre>
                    <p class="twx-help-note">
                        提示：session.lines 反映点击按钮那一刻的终端画面——先跑查看类命令（如 adb devices），
                        再点引用输出的按钮，即可实现「看输出 → 提取 → 组命令」的闭环。
                    </p>

                </div>
            </div>
        </div>
    `,
})
export class TemplateHelpModalComponent {
    @Output() done = new EventEmitter<void>()

    readonly sampleParam = SAMPLE_PARAM
    readonly sampleDelay = SAMPLE_DELAY
    readonly sampleFile = SAMPLE_FILE
    readonly sampleJs = SAMPLE_JS

    close (): void {
        this.done.emit()
    }

    backdrop (event: MouseEvent): void {
        if (event.target === event.currentTarget) {
            this.close()
        }
    }
}
