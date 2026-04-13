/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameComponent } from './components/GameComponent';

export default function App() {
  return (
    <div className="w-screen h-screen overflow-hidden bg-black text-white">
      <GameComponent />
    </div>
  );
}
