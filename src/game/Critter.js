export function Critter(x, y, dir) {
	this.x = x;
	this.y = y;
	this.dir = dir;
	this.activity = 0;
	this.life = 100;
	this.lastWound = -50;
	this.fallHeight = 0;
	this.timer = 0;
	this.speedX = 0;
	this.speedY = 0;
	this.shield = 0;
	this.timerEnd = 200;
}

Critter.prototype = {
	move : function(timer, scenery, strategy) {
		++this.timer;
		this.life = Math.max(this.life, 0);
		if (this.y >= scenery.height-1 && this.speedY>=0 && this.activity>-1) {
			this.activity = 9;
		}
		switch (this.activity) {
			case 0 : 
			case 1 : this.moveFaller(scenery, strategy); break;
			case 2 : this.moveParachutist(scenery); break;
			case 3 : this.moveBlocker(scenery); break;
			case 4 : this.moveBuilder(scenery); break;
			case 5 : this.moveBalloonner(scenery, strategy); break;
			case 6 : this.moveFlyer(timer, scenery); break;
			case 7 : this.moveToast(scenery); break;
			case 9 : this.wound(2, timer); break;
			case 12 : this.moveAshes(scenery); break;
		}
		this.x = Math.max(0, Math.min(scenery.width - 1, this.x));
	},
	moveWalker : function(scenery, distance, strategy) {
		if (!scenery.intersectBox(this.x+(this.dir==1?-1:-5), this.y+1, 7, 5)) {	
			var directions = strategy.getDirectionsAt(this.x, this.y);
			if (directions !=0) {	
				var rightWay = ((directions & (1<<(1-this.dir))) || (directions&5)==0);
				if (!rightWay) {
					this.activity = 3;
					this.timer = 0;
					this.dir *= -1;
				}
			}
		}
		if (this.activity>1) return;
		while (distance-- > 0) {
			if (scenery.intersectBox(this.x+3*this.dir, this.y-1, 1, 2)) {
				this.y-=3;
			}
			if (scenery.intersectBox(this.x+3*this.dir, this.y-11, 1, 12)) {
				var directions = strategy.getDirectionsAt(this.x, this.y);
				var rightWay = directions & (1<<(1-this.dir));
				if (rightWay) {
					var cliffHeight = scenery.assessCliffHeight(this.x+6*this.dir, this.y);
					if (cliffHeight > 0) {
						strategy.addCallForAction(4, this.x-this.dir*(cliffHeight+3), this.y, this.dir, cliffHeight*5+10);
					}
				}
				this.dir = -this.dir;
			} else {
				this.x += this.dir;
				this.fall(scenery, 3);
			}
		}
		this.speedX = this.dir;
		var newActivity = strategy.findCallForAction(this.x, this.y, this.dir);
		if (newActivity[0]) {
			this.activity = newActivity[0];
			this.timer = 0;
			this.timerEnd = newActivity[1];
		}
		for (var i=0; this.activity < 2 && i<strategy.hazards.length; ++i) {
			var hazard = strategy.hazards[i];
			var dy = hazard[4]+hazard[6]-this.y;
			var dx = (this.dir == 1 ? hazard[3]-this.x : this.x-hazard[3]-hazard[5]);
			if (dx>0 && this.y>hazard[4] && dy>-10) {	
				if (dx<hazard[6]-dy) {
					this.activity = 3;
					this.timer = 0;
					this.dir *= -1;
				} else if (dx<hazard[6]-dy+6) {
					this.activity = 4;
					this.timer = 0;
					this.timerEnd = (hazard[5]+dx)*5;
				}
			}
		}
	},
	moveFaller : function(scenery, strategy) {
		if (this.fall(scenery, 4)> 0) {
			if (this.fallHeight > 40) {
				this.activity = 2;
			} else {
				this.activity = 1;
			}
		} else {
			var remainingSteps = 4-this.fallHeight;
			this.fallHeight = 0;
			this.activity = 0;
			this.moveWalker (scenery, remainingSteps>>1, strategy);
		}
	},
	moveParachutist : function(scenery) {
		this.x += this.speedX;
		this.speedX *= .9;
		if (this.fall(scenery, 1)== 0) {
			this.fallHeight = 0;
			this.activity = 0;
			this.speedX = this.dir;
		}
	},
	moveBlocker : function(scenery) {
		if (this.fall(scenery, 4) > 0) {
			this.activity = 1;
			this.timer = 0;
			return;
		}
		if (this.timer > 255) {
			this.activity = 0;
			this.timer = 0;
		}
	},
	moveBuilder : function(scenery) {
		if (this.fall(scenery, 4) > 0) {
			this.activity = 1;
			this.timer = 0;
			return;
		}
		if (this.timer == 1) {
			scenery.addFloor(this.x, this.y, this.dir);
			scenery.addStairs(this.x, this.y, this.dir);
		}
		if ((this.timer%10)==0) {
			this.y -= 2;
			this.x += 2*this.dir;
			if (scenery.intersectBox(this.x+5*this.dir, this.y-10, 1, 1)) {
				this.dir *= -1;
				this.activity = 0;
				this.timerEnd = 200;
			} else {
				scenery.addStairs(this.x, this.y, this.dir);
			}
		}
		if (this.timer > this.timerEnd) {
			this.activity = 0;
			this.timerEnd = 200;
			this.timer = 0;
		}
	},
	moveBalloonner : function(scenery, strategy) {
		var directions = strategy.getDirectionsAt(this.x, this.y);
		if ((  this.y<20
			|| scenery.intersectBox(this.x-3, this.y-10, 7, 8)
			|| directions == 2
			|| ((directions&1) && this.dir==-1)
			|| ((directions&4) && this.dir==1))
			&& this.timer > 8) {	
			this.activity = 1;
		} else {
			++this.timer;
			--this.y;
			this.x += this.speedX;
		}
	},
	moveFlyer : function(timer, scenery) {
		this.speedY+=.3;
		var steps = Math.ceil(Math.max(Math.abs(this.speedY), Math.abs(this.speedX)));
		for (var i=0 ; i<steps ; ++i) {
			if (scenery.intersectBox(this.x+(this.speedX<0?-4:4), this.y-11, 1, 12)) {
				this.speedX=-this.speedX/4;
			}
			if (this.speedY<0 && scenery.intersectBox(this.x+(this.speedX<0?-4:-2), this.y-12, 7, 1)) {
				this.speedY=0;
			}
			if (this.speedY>0 && scenery.intersectBox(this.x+(this.speedX<0?-4:-2), this.y+1, 7, 1)) {
				this.wound(Math.max(0, 2*this.speedY+.05*this.speedX-50), timer);
				this.speedX=this.speedY=0;
				this.activity = 1;
			} 
			if (this.activity == 6) {
				this.x+=this.speedX/steps;
				this.y+=this.speedY/steps;
			}
		}	
	},
	moveToast : function(scenery) {
		if (!this.fall(scenery, 4)> 0) {
			this.activity = -1;
		}
	},
	moveAshes : function(scenery) {
		if (this.timer > 9) {
			this.activity = -1;
		}
	},
	fall : function(scenery, height) {
		var isFalling = true;
		var localFall = 0;
		while (isFalling && localFall<height) {
			if (scenery.intersectBox(this.x-3, this.y+1, 7, 1)) {
				isFalling = false;
				localFall = 0;
			} else {
				++this.fallHeight;
				++localFall;
				++this.y;
			}
		}
		return localFall;
	},
	useShield : function(aimX, aimY, gunActive) {
		if (gunActive && Math.abs(aimX-this.x) < 8 && Math.abs(aimY-this.y+8) < 16) {
			this.shield = Math.min(9, this.shield + 1);
		} else {
			this.shield = Math.max(0, this.shield - 1);
		}
	},
	sendFlying : function(speedX, speedY) {
		this.activity = 6;
		this.speedX = speedX;
		this.speedY = speedY;
	},
	wound : function(damage, timer) {
		if (this.life > 0) {
			this.life -= damage;
			if (damage > 0) {
				this.lastWound = timer;
			}
		}
		if (this.life <= 0) {
			switch(this.activity) {
				case 0: case 3: case 4: case 8: case 10: case 11:
					this.activity=12; this.timer=0; break;
				case 1: case 5: case 6:
					this.timer=20; this.activity=7; break;
				case 2:
					this.timer=0; this.activity=7; break;
				case 9:
					this.activity=-1; break;
			}
		}
	}
}
