# YoBriX, for whoever writes its code

It says where each brick of a collection goes: TypeScript, Node 24, no other package at run time. It is made to run whole in a browser, alone or inside
any web application, whole or in parts. Three aims decide everything:

1. **Simple for tired parents and for children**: short words, one place for each part, a plan one can follow with a box in the hands.
2. **Totally modular**: each piece can be used elsewhere.
3. **Code beyond reproach**: read [docs/contributing.md](docs/contributing.md) before writing.

[docs/architecture.md](docs/architecture.md) says where things are and what each layer may know. [docs/plan.md](docs/plan.md) says how a plan is made.

## Rules

- The same project always gives the same plan. A change of the engine that moves a part is told to the user before it is made.
- The files of Rebrickable and LDraw, and the catalogue made of them, never go in the repository: `data/` is ignored. Neither do the sets of a person.
- Nothing is downloaded without the user's yes, no package is added without asking, and nothing leaves the computer.
- The repository is public: what is pushed is seen by everyone. Pushing, publishing a version or a package is for the user to say.
- Never the logo of the LEGO Group, nor its pictures; its name only to say what the parts are, with the sentence of the README.
- `CHANGELOG.md`, `README.md`, the documentation and their French versions are kept true with each change.
- A piece for other pages is the page with some zones only; a tool of an assistant never takes out a set, a box or a rule. What `docs/embedding.md` says stays true for the pages that use it.
- The skill `check` before a commit and before saying that something works.
- A commit is named `Version x.y.z: what it brings`, or says in one line what it does.
