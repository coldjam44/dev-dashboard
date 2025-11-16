import classes from "./Table.module.css";
import { useLocale } from "next-intl";

import Image from "next/image";

function Table({
  headTitles,
  data,
  onEditItemClick,
  editButton,
  onDeleteItemClick,
  deleteButton,
}) {
  const locale = useLocale();

  return (
    <table className={classes.main}>
      <thead className={classes.Head}>
        <tr>
          {headTitles.map((title) => {
            return <th key={title}>{title}</th>;
          })}
          {editButton || deleteButton ? (
            <th>{locale === "en" ? "Action" : "اتخاذ إجراء"}</th>
          ) : null}
        </tr>
      </thead>
      <tbody className={classes.Body}>
        {data.map((item, i) => {
          return (
            <tr key={i}>
              {item.rowArray.map((cellData, i) => {
                return <td key={i}>{cellData}</td>;
              })}

              {editButton || deleteButton ? (
                <td>
                  <div className={classes.action}>
                    {editButton ? (
                      <button
                        type="button"
                        className={`${classes.actionBtn} ${classes.edit}`}
                        onClick={onEditItemClick.bind(this, item.obj)}
                      >
                        {editButton}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={classes.actionBtn}
                      onClick={onDeleteItemClick.bind(this, item.id)}
                    >
                      {deleteButton}
                    </button>
                  </div>
                </td>
              ) : null}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default Table;
