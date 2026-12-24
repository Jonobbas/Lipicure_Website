import ArticleShell from '@/components/content/ArticleShell';

export const metadata = { title: 'Founder Story | LipiCure', description: 'How LipiCure grew through curiosity, collaboration and people from many disciplines.' };

export default function FounderStoryPage() {
  return (
    <ArticleShell
      eyebrow="Founder Story"
      title="Growing a Vision Through Collaboration"
      intro="LipiCure was never intended to become the work of a single individual. It has grown through curiosity, collaboration and the collective wisdom of people from many different disciplines."
    >

      <section>
        <h2>The First Question</h2>

        <p>
          The journey began with a simple question:
        </p>

        <blockquote className="mt-6 border-l-2 border-cyanx pl-6 text-2xl leading-10 text-slate-200">
          "Can engineering discipline be combined with marine science to build a
          better way of developing biotechnology?"
        </blockquote>

        <p className="mt-8">
          Nearly two decades in heavy engineering, manufacturing quality and
          complex industrial projects developed a systems-first way of thinking.
          Lean, the Toyota Production System, Lean Startup and Agile reinforced
          one belief: meaningful breakthroughs create lasting value only when
          they can be translated into repeatable systems.
        </p>
      </section>

      <section>
        <h2>From an Idea to an Ecosystem</h2>

        <p>
          Exposure to the marine economy of Kanniyakumari revealed an opportunity
          far larger than a single product. Conversations with industry
          professionals uncovered practical challenges. Discussions with
          scientists opened new research directions. Doctors connected technology
          with real healthcare needs. Professors, incubators and innovation
          leaders contributed fresh perspectives, while entrepreneurs and
          ecosystem partners helped shape a broader vision.
        </p>

        <p>
          What was most surprising was how quickly the network expanded. Within
          just a few months, conversations with researchers, clinicians,
          professors, startup mentors and industrial experts transformed one idea
          into a growing collaborative movement.
        </p>
      </section>

      <section>
        <h2>Growing Together</h2>

        <p>
          Sowjanniya played an important role in transforming the vision into an
          entrepreneurial journey by helping build early ventures, operational
          capability and relationships that continue to strengthen LipiCure.
          Together with mentors, researchers, industry experts, doctors and
          collaborators, the idea continued to evolve.
        </p>

        <p>
          Every meaningful conversation added a new perspective. Every
          collaborator contributed new energy. The vision gradually expanded from
          a single concept into a multidisciplinary platform where science,
          engineering, medicine and entrepreneurship work together.
        </p>
      </section>

      <section>
        <h2>The Journey Ahead</h2>

        <p>
          Today, LipiCure is no longer simply a founder's story.
        </p>

        <p>
          It is the story of a growing community of scientists, clinicians,
          engineers, entrepreneurs, industry leaders, mentors and institutions
          working together to advance marine biotechnology through responsible
          innovation and collaborative problem solving.
        </p>

        <blockquote className="mt-10 border-l-2 border-cyanx pl-6 text-2xl leading-10 text-slate-200">
          "Every conversation strengthened the roots. Every collaborator added a
          new branch. Together, they continue to grow the LipiCure tree."
        </blockquote>
      </section>

    </ArticleShell>
  );
}
