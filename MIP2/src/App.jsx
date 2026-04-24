import { useState } from "react";
import Scene1 from "./components/Scene1";
import Endscene from "./components/Endscene";

function App() {
  const [scene, setScene] = useState("scene1");

  const handleScene1Complete = () => {
    setScene("endscene");
  };

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#2a2a2a] overflow-hidden">
      {scene === "scene1" && <Scene1 onComplete={handleScene1Complete} />}
      {scene === "endscene" && <Endscene />}
    </div>
  );
}

export default App;
