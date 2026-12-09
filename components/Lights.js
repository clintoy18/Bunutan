// A string of Christmas lights along the top of the page.
export default function Lights() {
  return (
    <div className="lights" aria-hidden="true">
      {Array.from({ length: 48 }, (_, i) => <i key={i} />)}
    </div>
  );
}
