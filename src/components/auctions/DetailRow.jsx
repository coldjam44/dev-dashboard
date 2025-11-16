import classes from "./DetailRow.module.css";

function DetailRow({ name, value }) {
  let valueJSX;

  if (typeof value === "string") {
    valueJSX = value;
  } else if (Array.isArray(value)) {
    valueJSX = (
      <ul>
        {value.map((v, i) => (
          <li key={i}>{v}</li>
        ))}
      </ul>
    );
  } else {
    valueJSX = String(value);
  }

  return (
    <div className={classes.main}>
      <div className={classes.name}>{name}</div>
      <div className={classes.value}>{valueJSX}</div>
    </div>
  );
}

export default DetailRow;