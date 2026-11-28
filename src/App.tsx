import { Root } from './ui/Root';
import { Stage } from './ui/Stage';

export default function App() {
  return (
    <Stage>
      <div className="relative h-full w-full overflow-hidden">
        <Root />
      </div>
    </Stage>
  );
}
