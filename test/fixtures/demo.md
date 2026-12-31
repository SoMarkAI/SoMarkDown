# SoMarkDown Demo

## Image with description (For AI understaning display)
: **Figure 1:** The Stormtroopocat.

![The Stormtroopocat is sitting in the pic.](https://octodex.github.com/images/stormtroopocat.jpg)

## Tables

: **Table 1:** This is a table example in HTML syntax, only HTML format support spanning cells.

<table>
  <tr>
    <td colspan="4">
      **🚀 SoMarkDown Overview**

      Compatible with CommonMark, supporting components such as mathematics, chemistry, and code highlighting.
    </td>
  </tr>
  <tr>
    <td>
      **📦 Installation**

      `npm install somarkdown`
    </td>
    <td>
      **📐 Display Formula**

      $$ \int_a^b f(x)\,dx $$
    </td>
    <td>
      **🧪 SMILES Aspirin**

      $$\smiles{CC(=O)OC1=CC=CC=C1C(=O)O}$$
    </td>
    <td>
      **✨ Features**

      Paragraph mapping, high-speed rendering, multiple themes.
    </td>
  </tr>
  <tr>
    <td rowspan="2">
      **🖼️ Image Example**

      ![A random example image](https://picsum.photos/250/250?random=1)
    </td>
    <td>
      **🔢 Inline Formula**

      Supports $ \KaTeX $ and chemical extensions.
    </td>
    <td>
      **🎨 Code Highlighting**

      ```javascript
      const smd = new SoMarkDown();
      const html = smd.render(markdown)
      ```
    </td>
    <td>
      **📑 Table of Contents Generation**

      Auto-generate TOC

      **🏷️ Caption Support**

      Caption support for image and table components.
    </td>
  </tr>
  <tr>
    <td>
      **⚡ Build Command**

      `npm run build`
    </td>
    <td>
      **📚 Goal**

      SoMarkDown is also the output target protocol for the document intelligence parsing product [SoMark](https://somark.ai/).
    </td>
    <td>
      **🧩 Image Understanding**

      Supports the display of image understanding results.
    </td>
  </tr>
</table>

: **Table 2:** This is a table example in markdown syntax.

| Option | Description |
| ------ | ----------- |
| data   | path to data files to supply the data that will be passed into templates. |
| engine | engine to be used for processing templates. Handlebars is the default. |
| ext    | extension to be used for dest files. |

## Math
$$ E = mc^2 $$

Inline: $e^{i\pi} + 1 = 0$

The number of an equation is written after it, with or without a dotted line in between.

$$ \int_a^b f(x)\,dx = F(b) - F(a) $$(1)

$$ \sum_{k=1}^{n} k = \frac{n(n+1)}{2} $$......(2)

## Chemical Structure
$$ \smiles{CC(=O)Oc1ccccc1C(=O)O} $$

SMILES syntax has been integrated into mathematical expressions, allowing them to be easily combined.

$$\Delta G_{total} = \underbrace{\Delta G^{\ominus}}_{\text{Standard}} + RT \ln \left( \frac{[\text{ADP}] \cdot [P_i]}{[\smiles{C1=NC(=C2C(=N1)N(C=N2)[C@H]3[C@@H]([C@@H]([C@H](O3)COP(=O)(O)OP(=O)(O)OP(=O)(O)O)O)O)N}]} \right) < 0$$

## Chemistry (mhchem)
$$ \ce{CO2 + C -> 2 CO} $$

## Code
Inline `code`

Indented code

    // Some comments
    line 1 of code
    line 2 of code
    line 3 of code


Block code "fences"

```
Sample text here...
```

Syntax highlighting

``` js
var foo = function (bar) {
  return bar++;
};

console.log(foo(5));
```

## Diagrams (Mermaid)
: **Figure 2:** A flowchart in a `<mermaid>` tag.

<mermaid>
graph LR
  A[Document] --> B{Format}
  B -->|PDF| C[Parse]
  B -->|Image| D[Recognize]
  C --> E[SoMarkDown]
  D --> E
</mermaid>

A code block with the language `mermaid` is shown the same way.

```mermaid
sequenceDiagram
  participant U as User
  participant S as SoMarkDown
  U->>S: Markdown
  S-->>U: HTML
```

## Table of Contents
Use `[[toc]]`, but for the convenience of demonstration, it is not directly written here. You can modify and try it yourself

## Blockquotes


> Blockquotes can also be nested...
>> ...by using additional greater-than signs right next to each other...
> > > ...or with spaces between arrows.


## Lists

Unordered

+ Create a list by starting a line with `+`, `-`, or `*`
+ Sub-lists are made by indenting 2 spaces:
  - Marker character change forces new list start:
    * Ac tristique libero volutpat at
    + Facilisis in pretium nisl aliquet
    - Nulla volutpat aliquam velit
+ Very easy!

Ordered

1. Lorem ipsum dolor sit amet
2. Consectetur adipiscing elit
3. Integer molestie lorem at massa


1. You can use sequential numbers...
1. ...or keep all the numbers as `1.`

Start numbering with offset:

57. foo
1. bar

Numbers are shown the way they were written, even when some are left out:

1) First question
2) Second question
5) Fifth question

# h1 Heading
## h2 Heading
### h3 Heading
#### h4 Heading
##### h5 Heading
###### h6 Heading


## Horizontal Rules

___

---

***


## Blanks to fill in

A place to fill in stands in a tag, with or without an answer: the capital of France is <blank></blank>, and the capital of Japan is <blank><hw>Tokyo</hw></blank>.

Brackets are written around it, and then there is no line: Which one is a mammal? (<blank><hw>B</hw></blank>) [<blank></blank>](2 points)

It can have other shapes: 3 <blank shape="circle"><hw><</hw></blank> 5, 3 <blank shape="box"></blank> 5 = 8, <blank shape="grid"><hw>春天</hw></blank>. In a formula it is a command: $\frac{\blank{6}}{10} = \frac{(\blank{})}{5}$

<table><tr><td>Name</td><td><blank><hw>Li Ming</hw></blank></td><td>Date</td><td><blank></blank></td></tr></table>

Five underscores are a blank as well: the largest city of Japan is _____.

<table><tr><td>Name</td><td>\_____</td><td>Date</td><td>\_____</td></tr></table>

## Emphasis

**This is bold text**

__This is bold text__

*This is italic text*

_This is italic text_

~~Strikethrough~~

<u>One line</u>, <u><u>two lines</u></u>, <u><u><u>three lines</u></u></u>, and a second line <u>for a <u>part</u> of the text</u>

<u shape="wavy">Wavy</u>, <u shape="dashed">dashed</u> and <u shape="dotted">dotted</u> lines, also below formulas: <u shape="wavy">the speed is $v = \frac{s}{t}$</u>

A <u shape="emphasis">dot</u>, <u shape="emphasis-circle">circle</u> or <u shape="emphasis-triangle">triangle</u> below every character, and a <u shape="circle">circle</u> or <u shape="box">box</u> around a text

Several of them together: <u shape="wavy">a wavy line <u>and a normal one</u></u>, <u>a line with <u shape="emphasis">dots</u></u>, <u shape="box">a box with <u>a line</u></u>

==Highlighted text==

Superscript x^2^ or x<sup>2</sup>, subscript H~2~O or H<sub>2</sub>O

## Handwriting and corrections

Text that was written by hand is shown in handwriting: Name <u><hw>Li Ming 李明</hw></u>, score <hw>$\frac{95}{100}$</hw>

Crossed out text is followed by its correction: The meeting starts at <s>nine</s> <hw>ten</hw> o'clock.

Some text cannot be read: The temperature is <unclear></unclear> °C.

<hw>$$ v = \frac{s}{t} $$</hw>(3)

## Checkboxes

- [x] Read the instructions
- [ ] Sign the form

They can be anywhere in a text: Is this your first visit? [x] Yes [ ] No

## Image placeholders

An image without an address stands for a picture in the original document. It can be part of a text, such as "press the <img> button", or stand on its own:

<img>

## Stamps and footnotes

<stamp>Example Company
Contract Seal</stamp>

<table>
<tr><td>Approved</td><td>[x] Yes [ ] No</td></tr>
<tr><td>Comments</td><td>-</td></tr>
<tr><td>Signature</td><td><hw>Li Ming</hw></td></tr>
<tr><td>Seal</td><td><stamp>Example Company<br>Contract Seal</stamp></td></tr>
</table>

The number of a footnote is written as superscript.^1^

<footnote>1 The footnote itself can contain **Markdown**.</footnote>
