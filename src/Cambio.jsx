import { Component, createRef } from 'react';

// Compara la altura real antes y después del cambio de opción, sin retrasar la interacción.
// No monta copias de los controles ni anima cada tecla mientras se escribe un importe.
export default class Cambio extends Component {
  nodo = createRef();
  animaciones = [];
  cancelar = () => {
    this.animaciones.forEach(a => a.cancel());
    this.animaciones = [];
  };
  getSnapshotBeforeUpdate(prev) {
    if (prev.opcion === this.props.opcion) return null;
    const elemento = this.nodo.current;
    if (!elemento?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.cancelar();
      return null;
    }
    return elemento.getBoundingClientRect().height;
  }
  componentDidUpdate(prev, estado, anterior) {
    if (anterior === null) return;
    this.cancelar();
    const el = this.nodo.current;
    const fin = el.getBoundingClientRect().height;
    if (!anterior || !fin) return;
    const sentido = typeof prev.opcion==='number' && prev.opcion>this.props.opcion ? -1 : 1;
    const opciones = { duration:265, easing:'cubic-bezier(.2,.74,.24,1)' };
    if (Math.abs(anterior-fin)>1 && this.props.ajustar !== false) {
      this.animaciones.push(el.animate([
        {height:anterior+'px',overflow:'clip'}, {height:fin+'px',overflow:'clip'}
      ], opciones));
    }
    this.animaciones.push(el.animate([
      {opacity:.28, transform:'translate3d(' + sentido*9 + 'px, 4px, 0)'},
      {opacity:1, transform:'translate3d(0,0,0)'}
    ], opciones));
  }
  componentWillUnmount() { this.cancelar(); }
  render() {
    const {children, className='', etiqueta:Tag='div'} = this.props;
    return <Tag ref={this.nodo} className={'ml-cambio '+className}>{children}</Tag>;
  }
}
