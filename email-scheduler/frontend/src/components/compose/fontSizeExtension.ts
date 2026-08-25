import { Extension } from "@tiptap/core";

// TS note: `Extension.create<Options>()` is Tiptap's factory for adding a
// new command to the editor without defining a whole new Mark — here we
// piggyback on the TextStyle mark (which just renders a <span>) and set
// its `style` attribute directly, since Tiptap has no built-in font-size
// control out of the box.
export const FontSize = Extension.create({
  name: "fontSize",

  addOptions() {
    return { types: ["textStyle"] };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize || null,
            renderHTML: (attributes) => {
              if (!attributes.fontSize) return {};
              return { style: `font-size: ${attributes.fontSize}` };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setFontSize:
        (size: string) =>
        ({ chain }: any) =>
          chain().setMark("textStyle", { fontSize: size }).run(),
    } as any;
  },
});