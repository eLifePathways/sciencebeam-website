ScienceBeam is a free, open-source tool that turns research articles into JATS XML, the structured format that archives, indexes and publishing platforms need. A PDF records where text sits on a page. JATS records what each part is: the title, the authors and their affiliations, the abstract, the sections and the references. ScienceBeam reads PDFs directly and uses machine learning and AI algorithms to extract the information needed to identify a paper’s parts.

## How does ScienceBeam work?

At its core is ScienceBeam Parser, a Python implementation of the approach used by GROBID (a widely used open-source tool for extracting structure from scholarly documents). It runs a pipeline of small, specialised models, for example, one that divides the page into front matter, body and references, and others that read the title, authors and abstract, split the reference list into individual references and label each one.

Because each stage is separate, you can retrain or swap in a different model (statistical, deep learning, or LLM-based) without rebuilding the rest. Whoever deploys it picks a “profile” that balances speed, cost and accuracy. ScienceBeam is MIT-licensed, and the code, trained models and public datasets are all openly available.

## An ongoing project

The technology team at eLife have been working on semantic extraction since 2017 in various forms, collaborating with others throughout to try and unlock the information in scholarly PDFs. When we formed eLife Pathways in February 2026, we took on the challenge as part of our grant from Wellcome to continue this work.

Work on ScienceBeam is ongoing, and we plan to launch ScienceBeam as a service, where an API will allow you to send files for extraction and return structured JATS XML from the endpoint.

## Collaborator involvement

We’re building and maintaining ScienceBeam in partnership with the [Public Knowledge Project (PKP)](https://pkp.sfu.ca), and with support from [Stencila](https://stencila.io). It is built upon [GROBID](https://github.com/kermitt2/grobid), an open-source project by [Patrice Lopez](https://elifesciences.org/labs/d181861d/innovator-story-unlocking-knowledge-from-pdfs), and has been trained with benchmark data from [openRxiv](https://openrxiv.org), [PLOS](https://plos.org), [SciELO](https://scielo.org), [Open Research Europe](https://open-research-europe.ec.europa.eu) and [PKP](https://pkp.sfu.ca).

More detail about these collaborations can be found in the <a href="https://elifepathways.org" data-todo="Link to the blog post">eLife Pathways blog post</a>.

## Run it for yourself

While we continue working on ScienceBeam as a service, you can try the [demo](/demo/) with your own PDF articles.

ScienceBeam is a free and open-source project under the MIT licence, so if you’d rather keep everything in-house, the [code is on GitHub](https://github.com/eLifePathways/sciencebeam-parser) with a ready-made [Docker setup](https://github.com/eLifePathways/sciencebeam-parser#docker-usage). The trained models are on [Hugging Face](https://huggingface.co/elifepathways/sciencebeam-sequence-models).

## Work with us

eLife Pathways builds open infrastructure that is free to use, adapt and extend. Free doesn’t always mean easy to adopt, though. If you’d like help getting ScienceBeam into your workflow, we can offer support with integration, hosting and customisation. If you hold openly licensed articles with matching PDFs and JATS XML, contributing them helps ScienceBeam work better for everyone.

Whether you’re a journal, a preprint server, a platform provider or a funder, we’d like to hear from you.

Email [technology@elifesciences.org](mailto:technology@elifesciences.org) or [visit the eLife Pathways site](https://elifepathways.org) to get in touch.
