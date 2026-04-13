export function Controls() {
	this.mouseX = 0;
	this.mouseY = 0;
	this.swipeScrollX = 0;
	this.toolBelowMouse = -1;
	this.windowLayout = false;
	this.mouseInPlayArea = false;
	this.offsetX = 0;
	this.mouseLeftButton=false;
	this.totalClear();
	this.scrollOnSwipe = false;
}

Controls.prototype = {
	totalClear : function() {
		this.controlLeft=false;
		this.controlRight=false;
		this.controlEscape=false;
		this.lastKeyDown=0;
	},
	onKeyUp : function(event) {
		return !this.keyControl(event, false);
	},
	onKeyDown : function(event) {
		return !this.keyControl(event, true);
	},
	keyControl : function(event, value) {
		var handled = true;
		var key = 0;
		if (window.event) {
			key = window.event.keyCode;
		} else {
			key = event.which;
		}
		if (value) {
			this.lastKeyDown = key;
		}
		switch (key) {
			case 37 : this.controlLeft = value; break;
			case 39 : this.controlRight = value; break;
			case 27 : this.controlEscape = value; break;
			default : handled = false;
		}
		return handled;
	},
	onMouseUp : function(event) {
		this.mouseLeftButton=false;
		return true;
	},
	onMouseDown : function(event) {
		this.mouseLeftButton=true;
		return true;
	},
	onTouchStart : function(event) {
		this.onMouseMove(event);
		this.swipeStart = { x:this.mouseX, y:this.mouseY };
		this.swipeScrollX = 0;
		return this.onMouseDown(event);
	},
	onTouchEnd : function(event) {
		event.preventDefault();
		this.toolBelowMouse = -1;
		this.buttonAreaX = this.buttonAreaY = -1;
		return this.onMouseUp(event);
	},
	onTouchMove : function(event) {
		event.preventDefault();
		var result = this.onMouseMove(event);
		this.swipeScrollX = this.mouseX - this.swipeStart.x;
		return result;
	},
	acknowledgeMouseClick : function() {
		this.mouseLeftButton=false;
	},
	onMouseMove : function(event) {
		var clientX = 0, clientY = 0;
		if ('changedTouches' in event && event.changedTouches.length > 0) {
			clientX = event.changedTouches[0].clientX;
			clientY = event.changedTouches[0].clientY;
		} else if ('clientX' in event && 'clientY' in event) {
			clientX = event.clientX;
			clientY = event.clientY;
		}
		if (this.windowLayout) {
			this.mouseX=Math.floor(clientX/this.windowLayout.pixelRatio);
			this.mouseY=Math.floor(clientY/this.windowLayout.pixelRatio);
			this.worldX=this.mouseX-this.offsetX;
			this.worldY=this.mouseY+256-this.windowLayout.playArea[3];
			this.buttonAreaX = Math.floor(4*this.mouseX/this.windowLayout.titleScreen[0]);
			this.buttonAreaY = (this.mouseY>this.windowLayout.titleScreen[1] ? (1+((this.mouseY-this.windowLayout.titleScreen[1])>>5)) : 0);
			this.toolBelowMouse = -1;
			var localX = this.mouseX-this.windowLayout.playArea[0];
			var localY = this.mouseY-this.windowLayout.playArea[1];
			this.mouseInPlayArea = (localX>=0 && localX<this.windowLayout.playArea[2] && localY>=0 && localY<this.windowLayout.playArea[3]);
			localX = this.mouseX-this.windowLayout.toolBar[0];
			localY = this.mouseY-this.windowLayout.toolBar[1];
			if (localX>=0 && localX<this.windowLayout.toolBar[2] && localY>=0 && localY<this.windowLayout.toolBar[3]) {
				this.toolBelowMouse = Math.floor(this.windowLayout.toolBar[4] ? localX/this.windowLayout.toolBar[4] : localY/this.windowLayout.toolBar[5]);
			}
			localX = this.mouseX-this.windowLayout.controlBar[0];
			localY = this.mouseY-this.windowLayout.controlBar[1];
			if (localX>=0 && localX<this.windowLayout.controlBar[2] && localY>=0 && localY<this.windowLayout.controlBar[3]) {
				this.toolBelowMouse = 16+Math.floor(this.windowLayout.controlBar[4] ? localX/this.windowLayout.controlBar[4] : localY/this.windowLayout.controlBar[5]);
			}
		}
		return true;
	},
	onHScroll : function(offsetX) {
		this.offsetX = offsetX;
		this.worldX=this.mouseX-this.offsetX;
	},
	onLayoutChange : function(windowLayout) {
		this.windowLayout = windowLayout;
	}
}
