# 综合预览内嵌 Mermaid 设计

## 目标

让“综合”Markdown 工作台识别 `mermaid` 围栏并实时渲染 SVG；导出的 HTML 与 PDF 必须包含最终图形，而不是 Mermaid 源码或加载占位符。

## 设计

- 沿用现有 `marked.Renderer().code` 扩展点，将 `mermaid` 围栏转换为带 Base64 源码的 `.mermaid-block` 占位元素。
- 新增综合模式专用的异步 hydration：调用现有 Mermaid 10.9.1 运行库，把每个占位元素替换成 SVG；单图失败只显示块内错误。
- Mermaid 初始化继续由 `ensureMermaidInit()` 统一负责，主题与独立 Mermaid 标签页一致。
- Markdown 每轮渲染分配递增版本号；过期的异步结果不得更新状态栏或覆盖新预览。
- HTML/PDF 导出共用一个 `prepareMdExport()`：立即刷新预览并等待 PlantUML、Mermaid hydration 完成后再抓取 DOM。
- 示例文章加入 Mermaid 围栏，便于人工验证。

## 验收标准

1. 综合模式可渲染一个或多个 Mermaid 围栏。
2. Mermaid 语法错误不影响其余 Markdown，错误信息经过 HTML 转义。
3. 快速连续编辑时，旧渲染结果不覆盖新内容。
4. HTML 导出内含 Mermaid SVG，不含“Mermaid 渲染中”占位文字。
5. PDF 导出在图形 hydration 完成后截图。
6. 现有 PlantUML、JSON 内嵌块与独立 Mermaid 标签页保持可用。

