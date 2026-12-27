import type { Personalization } from '@learning-lab/shared';

const fields = [
  ['university', 'University', 'UC San Diego'],
  ['courseName', 'Course name', 'CSE 100'],
  ['professor', 'Professor', 'Niema Moshiri'],
  ['academicTerm', 'Academic term', 'Winter 2027'],
  ['knowledgeLevel', 'What do you already know?', 'Comfortable with C++ basics'],
  ['studyTime', 'Available study time', '30 minutes a day'],
] as const;

export function ClassDetails({
  value,
  onChange,
}: {
  value: Personalization;
  onChange: (value: Personalization) => void;
}) {
  return (
    <div className="class-fields">
      {fields.map(([key, label, placeholder]) => (
        <label key={key}>
          {label}
          <input
            className="input"
            placeholder={placeholder}
            value={value[key] ?? ''}
            onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          />
        </label>
      ))}
      <label>
        Learning objectives
        <textarea
          className="textarea"
          rows={2}
          placeholder="What would you like to be able to do?"
          value={value.learningObjectives ?? ''}
          onChange={(e) => onChange({ ...value, learningObjectives: e.target.value })}
        />
      </label>
    </div>
  );
}
