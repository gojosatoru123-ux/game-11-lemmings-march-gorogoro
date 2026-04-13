export function Strategy(playField) {
	this.playField = playField;
}

Strategy.prototype = {
	clear : function(traps) {
		this.callsForAction = [];
		this.resetDirectionsTable(traps);
		this.hazards = [];
	},
	resetDirectionsTable : function(traps) {
		this.directionsTable = [];
		this.directionsQueue = [];
		this.directionsSteps = [];
		var cols = (this.playField.width + 31) >> 5;
		var rows = (this.playField.height + 31) >> 5;
		for (var i=0; i<cols; ++i) {
			var rowData = [];
			var stepData = [];
			for (var j=0; j<rows; ++j) {
				rowData.push(0);
				stepData.push(-2);
			}
			this.directionsTable.push(rowData);
			this.directionsSteps.push(stepData);
		}
		for (var i=0; i<traps.length; ++i) {
			if (traps[i].type == 6) {
				var tx = Math.min(cols - 1, Math.max(0, traps[i].x >> 5));
				var ty = Math.min(rows - 1, Math.max(0, traps[i].y >> 5));
				this.directionsTable[tx][ty] = 16;
				this.directionsSteps[tx][ty] = 0;
				this.directionsQueue.push({x:tx, y:ty});
			}
		}
	},
	fillDirectionsTable : function() {
		if (this.directionsQueue.length == 0) {
		} else {
			var square = this.directionsQueue.shift();
			var nextStep = 1+this.directionsSteps[square.x][square.y];
			var cols = (this.playField.width + 31) >> 5;
			if (square.x > 0) {
				if (this.directionsSteps[square.x-1][square.y]==-2) {
					this.directionsQueue.push({x:square.x-1, y:square.y});
					this.directionsSteps[square.x-1][square.y] = nextStep;
				}
				if (this.directionsSteps[square.x-1][square.y] == nextStep) {
					this.directionsTable[square.x-1][square.y] |= 1;
				}
			}
			if (square.x+1 < cols) {
				if (this.directionsSteps[square.x+1][square.y]==-2) {
					this.directionsQueue.push({x:square.x+1, y:square.y});
					this.directionsSteps[square.x+1][square.y] = nextStep;
				}
				if (this.directionsSteps[square.x+1][square.y] == nextStep) {
					this.directionsTable[square.x+1][square.y] |= 4;
				}
			}
			if (square.y > 0) {
				if (this.directionsSteps[square.x][square.y-1] == -2) {
					this.directionsQueue.push({x:square.x, y:square.y-1});
					this.directionsSteps[square.x][square.y-1] = nextStep;
				}
				if (this.directionsSteps[square.x][square.y-1] == nextStep) {
					this.directionsTable[square.x][square.y-1] |= 2;
				}
			}
			if (square.y < rows - 1) {
				if (this.directionsSteps[square.x][square.y+1] == -2) {
					this.directionsQueue.push({x:square.x, y:square.y+1});
					this.directionsSteps[square.x][square.y+1] = nextStep;
				}
				if (this.directionsSteps[square.x][square.y+1] == nextStep) {
					this.directionsTable[square.x][square.y+1] |= 8;
				}
			}
		}
	},
	getDirectionsAt : function(x,y) {
		x=Math.min(this.playField.width-1, Math.max(0, x));
		if (y < 0) {
			return this.directionsTable[x>>5][0] | 2;
		}
		y=Math.min(this.playField.height-1, Math.max(0, y));
		return this.directionsTable[x>>5][y>>5];
	},
	addCallForAction : function(action, x, y, direction, duration) {
		for (var i=0; i<this.callsForAction.length; ++i) {
			var call = this.callsForAction[i];
			if (call.action == action && call.x == x && call.y == y && call.dir == direction) {
				return false;
			}
		}
		this.callsForAction.push({action:action, x:x, y:y, dir:direction, ack:false, duration:duration});
		return true;
	},
	findCallForAction : function(x, y, direction) {
		for (var i=0; i<this.callsForAction.length; ++i) {
			var call = this.callsForAction[i];
			if (!call.ack && (call.dir == direction || !direction) && Math.abs(call.x - x) < 3 && Math.abs(call.y - y) < 6) {
				call.ack = true;
				return [call.action, call.duration];
			}
		}
		return [0, 0];
	},
	addHazard : function(trap) {
		if (trap.type !=2) return;
		var trapLeft = (trap.dir==-1?trap.x-40:trap.x+10);
		this.hazards.push([trap.x, trap.y, trap.dir, trapLeft, trap.y-20, 30, 15]);
	},
	removeHazard : function(trap) {
		if (trap.type !=2) return;
		for (var i=0; i<this.hazards.length; ++i) {
			if (this.hazards[i][0]==trap.x && this.hazards[i][1]==trap.y) {
				this.hazards.splice(i, 1);
				return;
			}
		}
	}
}
