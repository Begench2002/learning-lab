import campus from '../art/campus.svg';
import processor from '../art/processor.svg';
import letters from '../art/letters.svg';
import library from '../art/library.svg';
import discovery from '../art/discovery.svg';
import orbit from '../art/orbit.svg';

// Decorative only. Keep cover selection local and independent of course matching.
function illustration(id: string, title: string) {
  if (id === 'cse100') return campus;
  if (id === 'sample-sanskrit') return letters;
  if (
    id === 'sample-computer-architecture' ||
    /\b(computer|programming|software|hardware|algorithms?|circuits?|coding|python|javascript|cse)\b/i.test(
      title,
    )
  )
    return processor;
  if (
    /\b(bio\w*|chem\w*|anatomy|physiology|cardiac|circulation|cells?|genetics|medicine|ecology|botany|neuro\w*|health|nutrition|science|plants?)\b/i.test(
      title,
    )
  )
    return discovery;
  if (
    /\b(astronomy|space|physics|algebra|geometry|statistics|calculus|math\w*|planets?|cosmology|mechanics|astrophysics|solar)\b/i.test(
      title,
    )
  )
    return orbit;
  return library;
}

export function CourseArt({ id, title }: { id: string; title: string }) {
  return (
    <span className="course-cover">
      <img alt="" src={illustration(id, title)} />
    </span>
  );
}
