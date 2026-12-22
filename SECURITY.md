# Security and operator responsibility

**Forma is self-service software.** The person or organisation running Forma
is its operator and is responsible for that deployment.

## Code from a project runs as you

Forma runs on your machine, under your account. Reading a project starts
none of its code. Some commands start another program, and this table names
all of them.

| Command | It starts |
| --- | --- |
| `forma impact` with no file, or with `--base` | Your own Git, to list changed paths. It turns off the filters and helpers that Git could start in turn. |
| `forma trial`, `run` and `generate` | The Spock executable you chose with `FORMA_SPOCK`, and for a proof the Z3 you chose with `FORMA_Z3` |
| `forma intent` | The Intent command that comes with the package. It can change the collection. |
| `forma-toolchain` | `/usr/bin/tar`, to unpack the Spock archive, and the new Spock, to ask for its version |
| `forma observe` and `replay`, and `trial` or `run` on a drive test | **Code from the project**, which is a recorder or a driver |

**Code from the project needs `--allow-exec` every time.** Without it Forma
refuses before anything runs. With it, the code can do whatever your account
can. It can change files, use the network and reach other services. Read it
first, and give it data you can lose.

Two things limit what this code is given. Neither of them contains it.

- **It gets an almost empty environment.** That holds a temporary home, a
  temporary folder and a search path with Node alone. The credentials in your
  shell are not passed on. The code can still read any file that you can.
- **A project cannot supply the tools.** Forma refuses a Spock, a Z3 or a Node
  that lies inside the project.

What must never leak or break belongs on a machine where no such code runs.

## Access, files and traffic

Forma reads inside the project it was given. It refuses a symbolic link, a
path that leads upwards and a folder that belongs to another Git repository
or another Forma project. A command that saves something writes inside the
`forma/` folders of the project. A reading can also refresh its local index in
`forma/.index/`, unless you set `FORMA_INDEX=off`. `forma prune` removes files
only with `--apply` and the plan it printed.

A saved run holds complete copies of the models, the recordings and the
answers, and Git then keeps them. Leave credentials, personal data and private
traces out of anything a theory records.

The live Explorer listens on this machine only, at `127.0.0.1`. Each start
makes a random token and prints it in the address. Every request for project
data must carry the token, so another user of the machine and a web page from
elsewhere are both turned away. The Explorer answers reads only. Whoever has
the printed address can read the project until you stop the server.

An export is one page that holds the whole reading, with models, histories,
recordings and linked text. It is not encrypted. Read it as if you were the
recipient before you send it.

Forma sends nothing from a project anywhere, and nothing to the people who
make it. `forma-toolchain` is the one command that uses the network. It
fetches the pinned Spock archive from its release page and accepts it only
when the size and the SHA-256 match the values in the package. The npm package
runs nothing when it is installed. Its `content-manifest.json` lists each file
with a SHA-256.

Forma calls no language model. An agent that works with Forma sends what it
reads to the provider of its own. It can also take theories and findings as
facts about your software. One of them can be wrong, or written to mislead.
Review a change to `forma/` as carefully as a change to code.

## Under the operator's control

The operator decides which projects, recorders, drivers, tools and agents may
be used. An agent's behaviour depends on its language model, instructions and
inputs. The permissions of its tools, accounts and execution environment
determine what it can access and change.

The operator grants and reviews access, protects credentials and data and
decides what may be shared with providers. The operator remains responsible
for verifying results, managing the effects of code that was allowed to run,
responding to incidents and recovering data.

A result of Forma speaks about a model, or about the executions that were
observed. The operator decides whether that is enough to rely on the software.

## No warranties

To the fullest extent permitted by applicable law, Forma is provided “as is”
without warranties of any kind, express, implied or statutory, including
warranties of merchantability, fitness for a particular purpose and
non-infringement.

The maintainers do not guarantee the security, availability or reliability of
Forma, the behaviour of any tool or agent or the accuracy or safety of any
result.

## No support or submissions

The maintainers do not provide managed services, technical support or
incident response. They do not accept requests or submissions of any kind,
including support requests, feature requests, bug reports, vulnerability
reports or contributions.

**Do not send the maintainers private, personal or confidential
information.** This includes credentials, project files, models, recordings,
prompts, session histories, logs and exports.

If someone else runs Forma for you, follow that operator's procedures for
access, privacy and incidents.
