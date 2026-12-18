# XML CDATA Language Injection

一个本地 VS Code 扩展：在 XML 的 `<![CDATA[ ... ]]>` 内，根据行首的语言标记注入对应语言的 TextMate 语法高亮。支持 Groovy、JavaScript、Kotlin。

## 文件结构

```text
.
├── package.json                          # 扩展清单、语法注入、设置声明
├── extension.js                          # 读取默认语言设置并重写语法文件
└── syntaxes/
    └── xml-cdata-groovy.tmLanguage.json  # TextMate 注入语法
```

## 功能

### 用注释标记语言

在 CDATA 内用独占一行的 `// @lang=<语言>` 指定后续代码的语言：

```xml
<script><![CDATA[
// @lang=groovy
def x = "hello"
println x
]]></script>
```

支持的语言名：`groovy`、`javascript`、`kotlin`。标记允许行首空白，也允许 `@lang = groovy` 这种带空格的写法。

同一个 CDATA 内可以多次切换：

```xml
<script><![CDATA[
// @lang=groovy
def x = 1
// @lang=javascript
const y = 2;
// @lang=kotlin
val z = 3
]]></script>
```

没有标记的 CDATA 保持原样，不做自动语言猜测。

### 默认语言

在 VS Code 的 `settings.json`（用户级或工作区 `.vscode/settings.json`）中配置：

```json
"xmlCdataInjection.defaultLanguage": "groovy"
```

可选值：`""`（默认，不注入任何语言）、`groovy`、`javascript`、`kotlin`。

设置变化时 `extension.js` 会重写 `syntaxes/xml-cdata-groovy.tmLanguage.json`，并提示重载窗口使语法生效。因此选择非空默认语言后，git 会看到该语法文件被修改，这是预期行为；设置回 `""` 会恢复原文件。

## 安装与运行

### 方式一：作为已安装扩展

把整个项目目录复制或链接到：

```text
~/.vscode/extensions/xml-cdata-groovy-injection
```

然后执行 `Developer: Reload Window`。

### 方式二：扩展开发宿主调试

```bash
code --extensionDevelopmentPath=/Users/james/src/moqui/vscode-xml-embeGroovy
```

若要用命令行预置默认语言，可用临时用户目录：

```bash
mkdir -p /tmp/vscode-cdata-debug/User
cat > /tmp/vscode-cdata-debug/User/settings.json <<'EOF'
{
  "xmlCdataInjection.defaultLanguage": "groovy"
}
EOF

code --extensionDevelopmentPath=/Users/james/src/moqui/vscode-xml-embeGroovy \
     --user-data-dir=/tmp/vscode-cdata-debug \
     --extensions-dir=/Users/james/.vscode/extensions
```

`--extensions-dir` 保留本机已安装扩展，否则 Groovy（`vscjava.vscode-gradle`）和 Kotlin（`redhat.java`）语法会缺失。

## 依赖的语法包

- `source.groovy`：来自 VS Code 内置 Groovy 扩展或 `vscjava.vscode-gradle`。
- `source.js`：来自 VS Code 内置 JavaScript 扩展。
- `source.kotlin` / `source.gradle-kotlin-dsl`：本环境只注册了 `gradle-kotlin-dsl`（来自 `redhat.java`），所以 Kotlin 注入同时 `include` 了两者，并把 `meta.embedded.kotlin.cdata` 映射到 `gradle-kotlin-dsl`。若以后安装了提供 `kotlin` 语言 ID 的扩展，可自行修改 `package.json` 中的映射。

缺少对应语法包时，`include` 会退化为空匹配，该语言不会高亮，但 XML 高亮不受影响。

## 验证

打开含语言标记的 XML，运行 `Developer: Inspect Editor Tokens and Scopes`，确认：

- 标记后的代码命中 `meta.embedded.<language>.cdata` 以及对应语言的 scope；
- CDATA 外的 XML 标签仍命中 `meta.tag.xml` 等内置 scope；
- `]]>` 仍由 XML 语法处理。

## 限制

- TextMate 语法是静态的，无法做任意运行时语言切换；支持的语言固定为上述三种。
- 语言标记必须独占一行，且位于 CDATA 内。
- 修改默认语言设置后需要重载窗口。
- TextMate 无法严格处理嵌套 CDATA，或 Groovy 字符串里恰好出现 `]]>` 的复杂情况。
