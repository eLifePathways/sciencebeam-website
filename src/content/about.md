ScienceBeam is a free, open-source tool that turns research articles into JATS XML, the structured format that archives, indexes and publishing platforms need. A PDF records where text sits on a page. JATS records what each part is: the title, the authors and their affiliations, the abstract, the sections and the references. ScienceBeam reads PDFs directly and uses machine learning and AI algorithms to extract the information needed to identify a paper’s parts.

## How does ScienceBeam work?

At its core is [ScienceBeam Parser](https://github.com/eLifePathways/sciencebeam-parser), which runs a pipeline of small, specialised models that divides the article page into front matter, body, and references; reads the title, authors, and abstract; and splits and labels the reference list into individual references. Each of these models can be retrained or replaced, including with newer AI models, without rebuilding the rest.

You can find more technical details <a href="https://github.com/eLifePathways/sciencebeam-parser#readme" data-todo="Confirm the link for the technical details">here</a>.

## An ongoing project

ScienceBeam is a key part of eLife Pathways’ Wellcome grant to co-develop free, open-source tooling with the wider community. Work on ScienceBeam is ongoing, and we will launch ScienceBeam as a service, with an API that lets you send files for extraction and return structured JATS XML from the endpoint.

## Collaborator involvement

We’re building ScienceBeam with the [Public Knowledge Project (PKP)](https://pkp.sfu.ca), our lead partner.

ScienceBeam is also shaped by a wider open-source community, including [Grobid](https://github.com/kermitt2/grobid), whose approach it builds on, and [Stencila](https://stencila.io), who contribute to its development.

Its models have been trained on benchmark data generously shared by PKP, [openRxiv](https://openrxiv.org), [PLOS](https://plos.org), [SciELO](https://scielo.org) and [Open Research Europe](https://open-research-europe.ec.europa.eu).

## Run it for yourself

While we continue working on ScienceBeam as a service, you can try the [demo](/demo/) with your own PDF articles.

ScienceBeam is a free and open-source project under the MIT licence, so if you’d rather keep everything in-house, the [code is on GitHub](https://github.com/eLifePathways/sciencebeam-parser) with a ready-made [Docker setup](https://github.com/eLifePathways/sciencebeam-parser#docker-usage). The trained models are on [Hugging Face](https://huggingface.co/elifepathways/sciencebeam-sequence-models).

## Work with us

If you’d like help getting ScienceBeam into your workflow, we can offer support with integration, hosting and customisation.

Whether you’re a journal, a preprint server, a platform provider or a funder, we’d like to hear from you.

Have any questions?

Email [technology@elifesciences.org](mailto:technology@elifesciences.org) or [visit the eLife Pathways site](https://elifepathways.org) to get in touch.
