import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Col, Container, Grid } from './Container';

describe('Container / Grid', () => {
  it('renders container and grid classes', () => {
    const h = renderToStaticMarkup(
      <Container as="main">
        <Grid>
          <Col span={4} md={6} lg={3}>x</Col>
        </Grid>
      </Container>,
    );
    expect(h).toContain('<main class="ui-container">');
    expect(h).toContain('class="ui-grid"');
    expect(h).toContain('ui-col-4 ui-md-6 ui-lg-3');
  });

  it('Col without spans adds no span classes', () => {
    expect(renderToStaticMarkup(<Col>x</Col>)).not.toContain('ui-col-');
  });
});
