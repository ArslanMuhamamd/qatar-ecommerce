import { useOccasions } from "../useOccasions.js";

export default function OccasionPicker({ value, onChange, disabled }) {
  const occasions = useOccasions(true);
  return <fieldset className="me-occasions" disabled={disabled}>
    <legend>Gift occasions</legend>
    <p>Select any that fit. Leave all unchecked to keep this product out of occasion collections.</p>
    <div>{occasions.map(([id, name]) =>
      <label key={id}>
        <input type="checkbox" checked={value.includes(id)}
          onChange={event => onChange(event.target.checked ? [...value,id] : value.filter(key => key !== id))} />
        {name}
      </label>)}</div>
  </fieldset>;
}
