import './StoryPage.css';
import storyDuoImage from '../../assets/images/home/campaign-1-mobile.webp';

import founderPortrait from '../../assets/images/story/founder.webp';

// Fill these in when she sends them; each line only appears once it has text.
const FOUNDER_NAME = '';
const FOUNDER_NOTE = '';

export default function StoryPage() {
  return (
    <div className="iris-story">
      {/* SECTION 1 — EDITORIAL INTRODUCTION */}
      <section className="iris-story-hero">
        {/* Decorative background typography */}
        <div className="iris-story-hero__background" aria-hidden="true">
          IRIS
        </div>

        <div className="iris-story-hero__content">
          <span className="iris-story-hero__eyebrow">
            OUR STORY — ROOTED IN CULTURE
          </span>

          <h1 className="iris-story-hero__title">
            Made to be
            <br />
            Remembered.
          </h1>

          <div className="iris-story-hero__divider" />

          <p className="iris-story-hero__description">
            IRIS began with a simple belief: denim does not have to choose
            between being contemporary and being connected to culture.
          </p>
        </div>
      </section>


      {/* SECTION 2 — THE STORY */}
<section className="iris-story-origin">
  <div className="iris-story-origin__container">

    {/* LEFT — BRAND STORY */}
    <div className="iris-story-origin__content">
      <span className="iris-story-origin__eyebrow">
        THE STORY
      </span>

      <h2 className="iris-story-origin__title">
        Contemporary denim.
        <br />
        <em>Rooted in culture.</em>
      </h2>

      <div className="iris-story-origin__divider" />

      <p>
        We saw an opportunity to take something familiar and make it
        distinctly ours. Denim has become a language of everyday style
        across the world, but we wanted to give it another layer — a
        connection to the colours, textiles, details and creative spirit
        of Africa.
      </p>

      <p>
        IRIS is a contemporary women's denim brand rooted in African
        culture. We create denim pieces that feel modern, feminine and
        effortless, while introducing carefully considered African
        textile details in unexpected ways.
      </p>

      <p>
        For us, culture is not about adding a print simply to make a
        garment look African. It is about intention. It can appear at
        a hem, along a side seam, inside a garment, through a woven
        label or in a detail you only notice when you look a little
        closer.
      </p>

      <p>
        That balance is at the heart of IRIS: contemporary silhouettes,
        thoughtful craftsmanship and a sense of cultural identity that
        feels natural rather than forced.
      </p>

      <p>
        We design for the woman who knows who she is. She wants clothes
        that make her feel confident and expressive, but she also wants
        pieces she can genuinely live in, pieces that can move with her
        from everyday moments to occasions that matter.
      </p>

      <p>
        Every IRIS piece is an invitation to wear something familiar in
        a new way. To carry culture forward. To express identity without
        having to explain it.
      </p>
    </div>

    {/* RIGHT — EDITORIAL PHOTOGRAPHY */}
    <div className="iris-story-origin__visual">
      <img
        className="iris-story-origin__image"
        src={storyDuoImage}
        alt="Three women laughing with IRIS shopping bags"
        loading="lazy"
      />

      <span className="iris-story-origin__image-caption">
        IRIS — ROOTED IN CULTURE
      </span>
    </div>

  </div>
</section>


{/* SECTION 3 — OUR PHILOSOPHY */}
<section className="iris-story-philosophy" id="philosophy">
  <div className="iris-story-philosophy__container">

    {/* LEFT — PHILOSOPHY INTRODUCTION */}
    <div className="iris-story-philosophy__content">
      <span className="iris-story-philosophy__eyebrow">
        OUR PHILOSOPHY
      </span>

      <h2 className="iris-story-philosophy__title">
        Let the culture
        <br />
        be felt,
        <br />
        <em>not forced.</em>
      </h2>

      <p>
        We believe the most powerful expression of culture does not
        always have to be loud. Sometimes it is in the detail you
        discover. A flash of print as you move. A carefully placed
        panel. A woven label. A familiar textile reimagined through
        a modern silhouette.
      </p>

      <p>
        Our collections are designed to move beyond trends. We create
        pieces to be worn, remembered and returned to.
      </p>

      <p>
        Because true style does not need an introduction.
      </p>
    </div>

    {/* RIGHT — BRAND PRINCIPLES */}
    <div className="iris-story-philosophy__principles">

      <div className="iris-story-philosophy__principle">
        <span className="iris-story-philosophy__number">01</span>
        <h3>CULTURE IN THE DETAILS</h3>
      </div>

      <div className="iris-story-philosophy__principle">
        <span className="iris-story-philosophy__number">02</span>
        <h3>CONFIDENCE IN EVERY SILHOUETTE</h3>
      </div>

      <div className="iris-story-philosophy__principle">
        <span className="iris-story-philosophy__number">03</span>
        <h3>STYLE BEYOND TRENDS</h3>
      </div>

    </div>
  </div>
</section>

{/* SECTION 4 — MEET THE FOUNDER */}
<section className="iris-story-founder">
  <div className="iris-story-founder__container">

    {/* LEFT — FOUNDER PORTRAIT */}
    <div className="iris-story-founder__visual">
      <img
        className="iris-story-founder__image"
        src={founderPortrait}
        alt={FOUNDER_NAME ? `${FOUNDER_NAME}, founder of IRIS` : 'The founder of IRIS'}
        loading="lazy"
      />
    </div>

    {/* RIGHT — FOUNDER STORY */}
    <div className="iris-story-founder__content">
      <span className="iris-story-founder__eyebrow">
        THE PERSON BEHIND IRIS
      </span>

      <h2 className="iris-story-founder__title">
        Meet the
        <br />
        <em>Founder.</em>
      </h2>

      <div className="iris-story-founder__divider" />

      {FOUNDER_NOTE && <p className="iris-story-founder__placeholder">{FOUNDER_NOTE}</p>}

      <div className="iris-story-founder__signature">
        {FOUNDER_NAME && <span>{FOUNDER_NAME}</span>}
        <small>FOUNDER, IRIS</small>
      </div>
    </div>

  </div>
</section>
    </div>
  );
}