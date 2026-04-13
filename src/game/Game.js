import { World } from './World.js';
import { SoundManager } from './SoundManager.js';

export function Game(controls, playField, savedData) {
	this.controls = controls;
	this.fastForward = false;
	this.pause = false;
	this.lastButtonClicked = -1;
	this.persistentData = {
		soundOn : (savedData.hasOwnProperty('soundOn') ?  savedData.soundOn : true),
		musicOn : (savedData.hasOwnProperty('musicOn') ?  savedData.musicOn : true),
		maxLevel : (savedData.hasOwnProperty('maxLevel') ?  savedData.maxLevel : 0)
	};
	this.level=(savedData.hasOwnProperty('maxLevel') ?  savedData.maxLevel : -1);
	this.tutorialPage=0;
	this.soundManager = new SoundManager(this.persistentData);
	this.world = new World(controls, playField, this.soundManager);
	this.finalLevel = this.world.loader.levelCount-1;
	this.wonLastLevel = false;
	this.gameAreaLayout = [0, 1600];
	this.state = -1;
}

Game.prototype = {
	init: function() {
		if (this.soundManager.initMusic()) {
			this.launch();
		} else {
			this.renderer.drawLoader(this.soundManager.initProgress/12);
			var self = this;
			setTimeout(function() {self.init();}, 10);
		}
	},
	launch : function() {
		this.changeState(0);
		var self = this;
		this.intervalId = setInterval (function() { self.mainLoop(); }, 40);
		var renderLoop = function() {
			self.renderLoop();
			self.animationFrameId = requestAnimationFrame(renderLoop);
		};
		this.animationFrameId = requestAnimationFrame(renderLoop);
	},
	destroy: function() {
		if (this.intervalId) clearInterval(this.intervalId);
		if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
		this.soundManager.stopMusic();
	},
	changeState : function(newState) {
		this.controls.totalClear();
		if (newState==1 || (newState==2 && this.state==2) || newState==3) {
			this.world.loadLevel(this.level);
			this.lastButtonClicked = -1;
			this.fastForward = false;
			this.pause = false;
		}
		if (newState==3) {
			this.tutorialPage=0;
		}
		this.renderer.notifyStateChange(this.state, newState, this.world.won());
		if (newState==2) {
			this.soundManager.startMusic();
		} else {
			this.soundManager.stopMusic();
		}
		this.state = newState;
	},
	mainLoop : function() {
		if (this.state == 0) {
			if (this.controls.mouseLeftButton) {
				this.controls.acknowledgeMouseClick();
				if (this.controls.buttonAreaY>0) {
					switch (this.controls.buttonAreaX) {
						case 0 : this.toggleSound(); break;
						case 1 : this.toggleMusic(); break;
						case 2 : 
							if (this.controls.buttonAreaY==2) {
								this.level = Math.max(-1, this.level-1);
							} else {
								this.level = Math.min(this.persistentData.maxLevel, this.level+1, this.finalLevel);
							}
							break;
						case 3 : this.changeState(this.level<0 ? 3 : 1); break;
					}
				}
			}
		}
		if (this.state == 1) {
			if (this.controls.mouseLeftButton) {
				this.controls.acknowledgeMouseClick();
				this.changeState(2);
			}
		}
		if (this.state == 3) {
			if (this.controls.mouseLeftButton) {
				this.controls.acknowledgeMouseClick();
				if (++this.tutorialPage == 15) {
					this.changeState(0);
					this.level = 0;
				}
			}
		}
		if (this.state>0 && this.state!=3) {
			this.renderer.scrollingInProgress = 0;
			if (this.controls.scrollOnSwipe) {
				if (this.controls.mouseLeftButton && this.world.draggedTrap==-3 && this.world.dragging) {
					this.renderer.scrollScenery(this.sceneryOffsetXAtRest+this.controls.swipeScrollX, true);
				} else {
					this.sceneryOffsetXAtRest = this.renderer.sceneryOffsetX;
				}
			} else if (this.controls.mouseY<256) {	
				var localX = this.controls.mouseX-this.gameAreaLayout[0];
				if ((localX>=0 || this.state!=2 || this.controls.toolBelowMouse==-1) && localX<12) {
					this.renderer.scrollScenery(5, false);
				}
				if (localX>=this.gameAreaLayout[1]-12 && (localX<this.gameAreaLayout[1] || this.state!=2 || this.controls.toolBelowMouse==-1)) {
					this.renderer.scrollScenery(-5, false);
				}
			}
			if (this.controls.controlLeft) {
				this.renderer.scrollScenery(10, false);
			}
			if (this.controls.controlRight) {
				this.renderer.scrollScenery(-10, false);
			}
		}
		if (this.state == 2) {
			if (this.controls.controlEscape) {
				if (this.lastButtonClicked == 3) {	
					this.changeState(0);
				} else {
					this.controls.totalClear();
					this.lastButtonClicked = 3;
				}
			}
			if (this.controls.mouseLeftButton) {
				if (this.controls.toolBelowMouse >= 16) {
					var buttonId = this.controls.toolBelowMouse - 16;
					this.controls.acknowledgeMouseClick();
					switch (buttonId) {
						case 0 : this.fastForward = false; this.pause = !this.pause; break;
						case 1 : this.pause = false; this.fastForward = !this.fastForward; break;
						case 2 : 
							if (this.lastButtonClicked == buttonId) {
								this.changeState(2);
								buttonId = -1;
							}
							break;
						case 3 : 
							if (this.lastButtonClicked == buttonId) {
								this.changeState(0);
								buttonId = -1;
							}
							break;
					}
					this.lastButtonClicked = buttonId;
				} else {
					this.lastButtonClicked = -1;
				}
			}
			this.world.processControls();
		}
		if (this.state == 3) {
			this.world.animateItems();
		}
		if (this.state == 2 && !this.pause) {
			this.world.animateItems();
			if (this.fastForward) {
				this.world.animateItems();
				this.world.animateItems();
			}
			if (this.world.won() || this.world.lost()) {
				if (this.world.won()) {
					this.soundManager.playLevelWon();
					this.wonLastLevel = (this.level == this.finalLevel);
					if (this.level < this.finalLevel) {
						++this.level;
						this.persistentData.maxLevel = Math.max(this.persistentData.maxLevel, this.level);
						this.storeData();
					}
				} else {
					this.soundManager.playLevelLost();
				}
				this.changeState(4);
			}
		}
		if (this.state == 4) {
			if (this.controls.mouseLeftButton) {
				this.controls.acknowledgeMouseClick();
				this.changeState(this.wonLastLevel?0:1);
			}
		}
	},	
	renderLoop : function() {
		this.renderer.drawMain();		
	},
	setRenderer : function(renderer) {
		this.renderer = renderer;
	},
	storeData : function() {
		localStorage.setItem("LemmingsData", JSON.stringify(this.persistentData));	
	},
	toggleSound : function() {
		this.persistentData.soundOn = ! this.persistentData.soundOn;
		this.storeData();
		this.soundManager.sfxFlagChanged();
	},
	toggleMusic : function() {
		this.persistentData.musicOn = !this.persistentData.musicOn;
		this.storeData();
	},
	layoutChanged : function(windowLayout) {
		this.gameAreaLayout[0] = windowLayout.playArea[0];
		this.gameAreaLayout[1] = windowLayout.playArea[2];
		this.controls.onLayoutChange(windowLayout);
	}
}
