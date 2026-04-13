import { LevelLoader } from './LevelLoader.js';
import { Strategy } from './Strategy.js';
import { Critter } from './Critter.js';

export function World(controls, playField, soundManager) {
	this.controls = controls;
	this.loader = new LevelLoader();
	this.soundManager = soundManager;
	
	this.highlightedTool = -1;
	this.playField = playField;
	this.strategy = new Strategy(this.playField);
	this.sourceRate = 43;
	
	this.dragStartObjectX = 0;
	this.dragStartObjectY = 0;
	this.dragStartMouseX = 0;
	this.dragStartMouseY = 0;
	this.dragValid = false;
	this.dragging = false;
	this.lastValidX = 0;
	this.lastValidY = 0;
	this.variableTool = 8;
	
	this.trapSize = [ [3, 3], [12, 27], [12, 15], [12, 25], [15, 27], [12, 27], [17, 27], [13, 25], [8, 27], [5, 21], [15, 27] ];
	this.explosionListeners = [];
}

World.prototype = {
	loadLevel : function(index) {	
		this.highlightedTool = -1;
		this.currentToolIndex = 5;
		this.currentTool = 5;
		this.predators = [];
		this.lastExplosionTime = -999;
		this.draggedTrap = -1;
		this.trapUnderMouse = -1;
		this.shotgunReloadTime = 0;
		this.levelIndex = index;

		var level = this.loader.getLevel(index);
		this.variableTool = index<15 ? 8 : 9;
		this.levelTitle = level[0];

		this.crittersFragged = 0;
		this.crittersInside = 0;
		this.crittersExited = 0;
		this.crittersWaitingAtSource = level[1];
		this.fragTarget = level[2];

		this.timer = 0;
		this.totalTime = level[3] * 25;

		this.tools = level[4].slice();
		this.traps = [];
		for (var i=0; i<level[5].length; i+=3) {
			this.createTrap(level[5][i], level[5][i+1], level[5][i+2]);		
		}
		this.playField.initFromDescription(level[6]);
		this.strategy.clear(this.traps);
	},
	getImportantLocations : function() {
		var xMin = this.playField.scenerySource.width;
		var xMax = 0;
		for (var i=0; i<this.traps.length; ++i) {
			if (this.traps[i].type == 6 || this.traps[i].type == 7) {
				xMin = Math.min(xMin, this.traps[i].x);
				xMax = Math.max(xMax, this.traps[i].x);
			}
		}
		return [xMin, xMax];
	},
	animateItems : function() {
		++this.timer;
		var scenery = this.playField; 
		var fraggedCount = 0;
		for (var i=0; i<this.predators.length; ++i)  {
			this.predators[i].move(this.timer, scenery, this.strategy);
			this.predators[i].useShield(this.controls.worldX, this.controls.worldY, this.currentTool == 5 && this.draggedTrap == -1);
			fraggedCount += (this.predators[i].activity < 0 ? 1 :0);
			
			for (var j=0; j<this.predators.length; ++j) {
				if (j != i && this.predators[j].activity == 3 && Math.abs(this.predators[i].x - this.predators[j].x) < 10 && Math.abs(this.predators[i].y - this.predators[j].y) < 10 && (this.predators[i].x - this.predators[j].x)*this.predators[i].dir < 0) {
					this.predators[i].dir *= -1;
					this.predators[j].timer = this.predators[j].timer & 127; 
				}
			}
		}
		this.crittersFragged = fraggedCount;
		this.crittersInside = this.predators.length-fraggedCount - this.crittersExited;
		this.animateTraps();
		this.strategy.fillDirectionsTable();
		this.strategy.fillDirectionsTable();
		if ((this.timer&1023)==0) {
			this.strategy.resetDirectionsTable(this.traps);
		}
	},
	animateTraps : function() {
		for (var i=0; i<this.traps.length; ++i) {
			if (this.draggedTrap != i) {
				var trap = this.traps[i];
				switch (trap.type) {
					case 0 :
						if (this.animateLandmine(trap)) {
							this.lastExplosionTime = this.timer;
							this.traps.splice(i, 1);
							if (this.draggedTrap>=i) --this.draggedTrap;
							--i;
						}
						break;
					case 1 : this.animateFan(trap); break;
					case 2 : this.animateFlamethrower(trap); break;
					case 3 : this.animateBalloonStand(trap); break;
					case 6 : this.animateExit(trap); break;
					case 7 : this.animateEntrance(trap); break;
					case 8 : this.animateCannonTower(trap); break;
					case 9 :
						if (this.animateDynamite(trap)) {
							this.lastExplosionTime = this.timer;
							this.traps.splice(i, 1);
							if (this.draggedTrap>=i) --this.draggedTrap;
							--i;
						}
						break;
					case 10 : this.animateBuildingBlock(trap); break;
				}
			}
		}
	},
	animateLandmine : function(trap) {
		var triggered = false;
		for (var j=0; !triggered && j<this.predators.length; ++j) {
			if (this.predators[j].activity > -1) {
				var dist2 = Math.pow(trap.x - this.predators[j].x, 2) + Math.pow(trap.y - this.predators[j].y + 6, 2);
				triggered = (dist2 < 60);
			}
		}
		if (triggered) {
			this.blowExplosives(trap.x, trap.y, 30, 50, 50);
			return true;
		} else {	
			this.applyGravity(trap);
		}
		return false;
	},
	animateFan : function(trap) {
		for (var j=0; j<this.predators.length; ++j) {
			if ( (this.predators[j].activity == 2 || this.predators[j].activity == 5) && Math.abs(trap.y - this.predators[j].y) < 10 && Math.abs(trap.x + 25*trap.dir - this.predators[j].x) < 20) {
				this.predators[j].speedX += trap.dir / (1+Math.abs(this.predators[j].x - trap.x - 10*trap.dir));
			}
		}
	},
	animateFlamethrower : function(trap) {
		for (var j=0; j<this.predators.length; ++j) {
			if ( Math.abs(trap.y - 6 - this.predators[j].y) < 8 && Math.abs(trap.x + 25*trap.dir - this.predators[j].x) < 15 && this.predators[j].activity != 7) {
				this.predators[j].wound(100 / ( 5 + Math.abs(this.predators[j].x - trap.x - 25*trap.dir)), this.timer);
			}
		}
		for (var i=0; i<this.traps.length; ++i) {
			var otherTrap = this.traps[i];
			if (otherTrap.type == 9 && Math.abs(otherTrap.y - 13 - trap.y) < 5 && Math.abs(otherTrap.x - 20*trap.dir - trap.x) < 20 && otherTrap.timer == 0) {
				otherTrap.timer = 50;
			}
		}
	},
	animateCannonTower : function(trap) {
		this.applyGravity(trap);
		var fireRate = 25;
		var damage = 25;
		if (trap.timer >= fireRate) {
			trap.timer = 0;
			trap.hitTime = -1;
			trap.targetCritter = -1;
			var minLife = 110;
			for (var j=0; j<this.predators.length; ++j) {
				var target = this.predators[j];
				var dist2 = Math.pow(trap.y - 6 - target.y, 2) + Math.pow(trap.x - target.x, 2);
				if (dist2 < 1600 && target.activity > -1) {
					if (target.life < minLife) {
						minLife = target.life;
						trap.targetCritter = j;
						trap.hitTime = Math.max(2, Math.ceil(Math.sqrt(dist2)/3));
					}
				}
			}
			trap.timer = 0;
		}
		if (trap.timer<=trap.hitTime && trap.targetCritter > -1) {
			var target = this.predators[trap.targetCritter];
			var dt = trap.timer/trap.hitTime;
			trap.pelletX = trap.x*(1-dt)+target.x*dt;
			trap.pelletY = (trap.y-13)*(1-dt)+(target.y-6)*dt;
			if (trap.timer==trap.hitTime) {
				target.wound(damage, this.timer);
				trap.targetCritter = -1;
			}
		}
		++trap.timer;
	},
	animateDynamite : function(trap) {
		this.applyGravity(trap);
		if (trap.timer>0) {
			--trap.timer;
			if (!trap.timer) {
				this.blowExplosives(trap.x, trap.y, 50, 100, 75);
				return true;
			}
		} else {	
			for (var i=0; i<this.traps.length; ++i) {
				if (this.draggedTrap != i) {
					var otherTrap = this.traps[i];
					if (otherTrap.type == 2 && Math.abs(otherTrap.y + 13 - trap.y) < 5 && Math.abs(otherTrap.x + 20*otherTrap.dir - trap.x) < 20) {
						trap.timer = 50;
					}
				}
			}
		}
		return false;
	},
	animateBuildingBlock : function(trap) {
		this.applyGravity(trap);
	},
	animateExit : function(trap) {
		this.applyGravity(trap);
		for (var j=0; j<this.predators.length; ++j) {
			if (this.predators[j].activity != 8 && Math.abs(trap.y - this.predators[j].y) < 8 && Math.abs(trap.x - this.predators[j].x) < 2) {
				this.predators[j].activity = 8;
				this.predators[j].timer = 0;
				++this.crittersExited;
				this.soundManager.playExit();
			}
		}
	},
	animateEntrance : function(trap) {
		if ((this.timer%this.sourceRate)==0 && this.crittersWaitingAtSource>0) {
			this.predators.push(new Critter(trap.x, trap.y, trap.dir));
			--this.crittersWaitingAtSource;
			++this.crittersInside;
		}
	},
	animateBalloonStand : function(trap) {
		for (var j=0; j<this.predators.length; ++j) {
			if ( (this.predators[j].activity == 0 || this.predators[j].activity == 1 || this.predators[j].activity == 2) && Math.abs(trap.y - this.predators[j].y) < 5 && Math.abs(trap.x - this.predators[j].x) < 2) {
				this.predators[j].activity = 5;
				this.predators[j].timer = 0;
			}
		}
	},
	blowExplosives : function(x, y, holeRadius, damage, strength) {
		this.playField.explode(x, y, holeRadius);
		for (var j=0; j<this.predators.length; ++j) {
			var dist2 = Math.pow(x - this.predators[j].x, 2) + Math.pow(y - this.predators[j].y + 6, 2);
			if (dist2<damage*12) {
				this.predators[j].sendFlying(strength*(this.predators[j].x-x)/dist2, strength*(-6+this.predators[j].y-y)/dist2);
				this.predators[j].wound(damage*10 / (10 + dist2), this.timer);
			}
		}
		this.soundManager.playExplosion();
		for (var i=0; i<this.explosionListeners.length; ++i) {
			this.explosionListeners[i].notifyExplosion(x, y, holeRadius, strength);
		}
	},
	applyGravity : function(trap) {
		++trap.speedY;
		for (var y=0; y<trap.speedY; ++y) {
			if (this.playField.intersectBox(trap.x-this.trapSize[trap.type][0], trap.y+1, this.trapSize[trap.type][0]*2+1, 1)) {
				trap.speedY=0;
			} else {
				++trap.y;
				trap.x+=trap.speedX/trap.speedY;
			}
		}
	},
	processControls : function() {
		if (this.shotgunReloadTime) {
			--this.shotgunReloadTime;
		}
		this.highlightedTool = this.controls.toolBelowMouse;
		if (this.highlightedTool>-1 && this.highlightedTool<this.tools.length && this.controls.mouseLeftButton && this.draggedTrap == -1) {
			this.currentToolIndex = this.highlightedTool;
			this.currentTool = (this.currentToolIndex == 4 ? this.variableTool : this.currentToolIndex);
			if (this.currentToolIndex>-1 && this.tools[this.currentToolIndex]>0) {
				this.draggedTrap = -2;
				this.trapUnderMouse = -1;
				this.dragging = true;
				this.dragStartMouseX = this.controls.worldX;
				this.dragStartMouseY = this.controls.worldY;
			}
		}		
		if (this.controls.mouseInPlayArea) {
			if (this.draggedTrap == -1) {
				this.dragging = false;
				this.dragValid = false;
				this.trapUnderMouse = this.performGrabTest(this.controls.worldX, this.controls.worldY, 5);
				if (this.controls.mouseLeftButton) {
					this.dragStartMouseX = this.controls.worldX;
					this.dragStartMouseY = this.controls.worldY;
					if (this.trapUnderMouse>-1 && this.canMoveTrap(this.traps[this.trapUnderMouse].type)) {
						this.draggedTrap = this.trapUnderMouse;
						this.dragStartObjectX = this.traps[this.draggedTrap].x;
						this.dragStartObjectY = this.traps[this.draggedTrap].y;
						this.strategy.removeHazard(this.traps[this.draggedTrap]);
					} else if (this.trapUnderMouse == -1) {	
						if (this.currentTool != 5 && this.currentToolIndex>-1 && this.tools[this.currentToolIndex]>0) {
							this.draggedTrap = -2;
						} 
						if (this.controls.scrollOnSwipe) {
							this.draggedTrap = -3;
						}
					}
				}
			} else {
				var dx = this.controls.worldX-this.dragStartMouseX;
				var dy = this.controls.worldY-this.dragStartMouseY;
				this.dragging = this.dragging || (dx*dx+dy*dy > 25);
				if (this.draggedTrap > -1) {
					if (this.dragging) {
						var newX = this.dragStartObjectX + dx;
						var newY = this.dragStartObjectY + dy;
						this.dragValid = this.canPlaceTrapAt(this.traps[this.draggedTrap].type, newX, newY);
						if (this.dragValid) {
							this.lastValidX = newX;
							this.lastValidY = newY;
						}
						this.traps[this.draggedTrap].x = newX;
						this.traps[this.draggedTrap].y = newY;
					}
					if (!this.controls.mouseLeftButton) {
						if (!this.dragging) {
							if (this.traps[this.draggedTrap].type == 1 || this.traps[this.draggedTrap].type == 2) {
								this.traps[this.draggedTrap].dir *= -1;
							}						
						} else {
							if (!this.dragValid) {
								this.traps[this.draggedTrap].x = this.lastValidX;
								this.traps[this.draggedTrap].y = this.lastValidY;
							}
						}
						this.strategy.addHazard(this.traps[this.draggedTrap]);
						this.draggedTrap = -1;
						this.dragging = false;
					}
				} else {
					this.dragValid = this.canPlaceTrapAt(this.currentTool, this.controls.worldX, this.controls.worldY);
					if (!this.controls.mouseLeftButton) {
						if (this.currentTool == 5) {
							if (!this.shotgunReloadTime && (!this.dragging || !this.controls.scrollOnSwipe)) {
								this.shootAt(this.controls.worldX, this.controls.worldY);
							}
						} else if (this.draggedTrap==-2 || !this.dragging) {
							if (this.currentToolIndex>-1 && this.tools[this.currentToolIndex]>0) {
								this.createTrap(this.currentTool, this.controls.worldX, this.controls.worldY);		
								--this.tools[this.currentToolIndex];
							}
						}
						this.draggedTrap = -1;
					}
				}
			}
		} else {
			if (this.draggedTrap != -1 && !this.controls.mouseLeftButton) {
				if (this.draggedTrap>-1) {
					if (this.traps[this.draggedTrap].type == 6) {
						this.traps[this.draggedTrap].x = this.dragStartObjectX;
						this.traps[this.draggedTrap].y = this.dragStartObjectY;
					} else {
						this.removeTrap(this.draggedTrap);
					}
				}
				this.draggedTrap = -1;
			}
		}
	},
	performGrabTest : function(x, y, distance) {
		for (var i=0; i<this.traps.length; ++i) {
			var trap = this.traps[i];
			var w = this.trapSize[trap.type][0];
			var h = this.trapSize[trap.type][1];
			if (x>trap.x-w-distance && x<trap.x+w+distance && y>trap.y-h-distance && y<trap.y+distance) {
				return i;
			}
		}
		return -1;
	},
	canMoveTrap : function(type) {
		return (type>-1 && type<4)||(type==9)||(type==6&&this.levelIndex>=29);
	},
	canPlaceTrapAt : function(type, x, y) {
		return true;
	},
	createTrap : function(type, x, y) {
		var newTrap = { type : type, x : x, y : y, speedX : 0, speedY : 0, dir : 1, timer : -1 };
		this.traps.push(newTrap);
		this.strategy.addHazard(newTrap);
	},
	removeTrap : function(trapIndex) {
		var toolType = this.traps[trapIndex].type;
		var toolTypeIndex = (toolType == this.variableTool ? 4 : toolType);
		++this.tools[toolTypeIndex];
		this.strategy.removeHazard(this.traps[trapIndex]);
		this.traps.splice(trapIndex, 1);
	},
	shootAt : function(x,y) {
		this.shotgunReloadTime = 15;
		var shieldHit = false;
		for (var j=0;  j<this.predators.length; ++j) {
			var goodAim = (Math.abs(x - this.predators[j].x) < 7) && (Math.abs(y - this.predators[j].y + 22) < 9);
			shieldHit = shieldHit || (Math.abs(x - this.predators[j].x) < 3) && (Math.abs(y - this.predators[j].y + 6) < 5);
			if (this.predators[j].activity == 5 && goodAim) {
				this.predators[j].activity = 6;
			}
		}
		if (shieldHit) {
			this.soundManager.playShotgunAndBounce();
		} else {
			this.soundManager.playShotgun();
		}
	},
	won : function() {
		return this.fragTarget ? this.crittersFragged >= this.fragTarget : this.timer >= this.totalTime;
	},
	lost : function() {
		return this.fragTarget ? this.timer >= this.totalTime || this.crittersWaitingAtSource + this.crittersInside + this.crittersFragged < this.fragTarget : this.crittersExited > 0;
	},
	addExplosionListener : function(listener) {
		this.explosionListeners.push(listener);
	}
}
