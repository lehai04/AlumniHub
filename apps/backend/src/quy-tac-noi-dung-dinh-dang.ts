/**
 * VAI TRÒ: Quy định thẻ và thuộc tính HTML được phép lưu.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
export const newsHtmlTags = [
  "p",
  "div",
  "span",
  "br",
  "hr",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "strike",
  "sub",
  "sup",
  "mark",
  "blockquote",
  "pre",
  "code",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "figure",
  "figcaption",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "colgroup",
  "col",
];
const size = /^(?:-?\d+(?:\.\d+)?(?:px|pt|em|rem|%|cm|mm|in)?|auto)$/i;
const color = /^(?:#[\da-f]{3,8}|(?:rgb|hsl)a?\([\d\s.,%/+-]+\)|[a-z]+)$/i;
export const newsHtmlStyles: Record<string, RegExp[]> = {
  color: [color],
  "background-color": [color],
  "font-family": [/^[\p{L}\d\s,'"_-]+$/u],
  "font-size": [size],
  "font-weight": [/^(normal|bold|bolder|lighter|[1-9]00)$/],
  "font-style": [/^(normal|italic|oblique)$/],
  "text-decoration-line": [
    /^(none|underline|line-through|overline)(\s+(underline|line-through|overline))*$/,
  ],
  "text-align": [/^(left|right|center|justify|start|end)$/],
  "text-decoration": [
    /^(none|underline|line-through|overline)(\s+(underline|line-through|overline))*$/,
  ],
  "vertical-align": [
    /^(baseline|middle|top|bottom|sub|super|text-top|text-bottom)$/,
  ],
  "line-height": [size, /^normal$/],
  "letter-spacing": [size, /^normal$/],
  "text-indent": [size],
  "white-space": [/^(normal|pre|pre-wrap|pre-line|break-spaces)$/],
  "list-style-type": [
    /^(disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman|none)$/,
  ],
  width: [size],
  height: [size],
  "max-width": [size],
  "min-width": [size],
  "border-collapse": [/^(collapse|separate)$/],
  "border-spacing": [size],
  float: [/^(left|right|none)$/],
};
for (const name of ["margin", "padding"])
  for (const side of ["", "-top", "-right", "-bottom", "-left"])
    newsHtmlStyles[name + side] = [
      /^(?:-?\d+(?:\.\d+)?(?:px|pt|em|rem|%|cm|mm|in)?|auto)(?:\s+(?:-?\d+(?:\.\d+)?(?:px|pt|em|rem|%|cm|mm|in)?|auto)){0,3}$/i,
    ];
for (const side of ["", "-top", "-right", "-bottom", "-left"]) {
  newsHtmlStyles[`border${side}-color`] = [color];
  newsHtmlStyles[`border${side}-width`] = [size];
  newsHtmlStyles[`border${side}-style`] = [
    /^(none|solid|dashed|dotted|double)$/,
  ];
  newsHtmlStyles[`border${side}`] = [
    /^(?:\d+(?:\.\d+)?(?:px|pt)\s+)?(?:solid|dashed|dotted|double|none)(?:\s+(?:#[\da-f]{3,8}|[a-z]+|rgba?\([\d\s.,%]+\)))?$/i,
  ];
}
export function safeNewsImage(src: string) {
  return (
    /^\/api\/news-content\/[a-z0-9-]{1,80}\/inline-images\/[a-f0-9-]{36}$/.test(
      src,
    ) ||
    /^https:\/\//i.test(src) ||
    /^\/assets\/[a-zA-Z0-9/_.-]+$/.test(src)
  );
}
