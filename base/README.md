# The Forma Base

A tool can search a model. It cannot tell you whether the model leaves out
the step where things go wrong, or whether the property would matter to
anyone. The Base is a set of pages about these judgements. Each gives an
argument, a hard case and a test to apply to a model of your own.

If you have never built a theory, run `forma guide first`. It takes one
small model from a first result to a conclusion. The pages here go on from
there.

## Four judgements

Every investigation asks for the same four, in this order. The tool enters
at the end.

1. **The observation.** State everything over something a participant outside
   the component can see. A request, a reply and a stored record qualify.
   Without that, no observation of the program can support or refute it.
2. **The property.** Write it together with the history that would break it.
   If you cannot think of one, the property is not ready.
3. **The assumption.** Name each condition that the component relies on and
   cannot bring about, with an owner and an event that would end it.
4. **The answer.** Compare the exact property, the part of the model that was
   searched and the fault that made the property false. Only then read the
   outcome.

If one of the four is wrong, the result can be correct and say nothing about
the decision.

## Cheaper evidence first

Most edits need no theory. Use the cheapest evidence that could prove you
wrong.

| The doubt is about | Use |
| --- | --- |
| One input and one expected value | A test |
| A pure function over many inputs | Generated tests |
| Speed or size | A measurement |
| An order of events, a stop between two steps, what somebody can tell apart, or a condition another team controls | A theory |

One property that an order of events could make false is enough to begin.

## Choose what to read

Print any page with `forma guide TOPIC`. For one bounded task with a clear
end, use [`forma guide flows`](flows.md).

| You are about to | Read |
| --- | --- |
| Write a model and a property that can fail | [model](model.md) |
| Choose between two explanations that fit the same events | [investigate](investigate.md) |
| Check whether a design stays within a simpler specification | [refinement](refinement.md) |
| Ask whether something finishes in time | [deadline](deadline.md) |
| Compare a model with a running program | [implementation](implementation.md) |
| Judge a change in what a program sends | [observe](observe.md) |
| Turn a commitment into a property, or a discovery into a proposal | [intent](intent.md) |
| Decide what a change does to an old conclusion | [change](change.md) |
| Give a project its boundary and its ways in | [navigation](navigation.md) |
| Work as an agent, or give one an assignment | [agent](agent.md) |

Three more topics give steps. `forma guide operating` covers writing a
theory in a project, `forma guide using` covers an edit to software that has
one, and `forma guide recover` covers a refusal. The [specification](../spec/SPEC.md)
decides every exact rule.
