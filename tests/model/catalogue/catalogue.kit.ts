// A catalogue of a few parts, in the files of Rebrickable.
import { gzipSync } from 'node:zlib';
import { type DrawingOf, type Measure, type Source, buildCatalogue } from '../../../src/model/catalogue/build.ts';
import { type ReadFile, openCatalogue } from '../../../src/model/catalogue/catalogue.ts';

export const FILES: Record<Source, string> = {
  part_categories: 'id,name\n11,Bricks\n14,Plates\n59,Minifig Heads\n',
  colors: 'id,name,rgb,is_trans\n0,Black,05131D,False\n4,Red,C91A09,False\n',
  parts: 'part_num,name,part_cat_id,part_material\n3001,Brick 2 x 4,11,Plastic\n3024,Plate 1 x 1,14,Plastic\n'
    + '3024pr1,"Plate 1 x 1, with ""1"" Print",14,Plastic\n3626c,Head,59,Plastic\n',
  part_relationships: 'rel_type,child_part_num,parent_part_num\nP,3024pr1,3024\n',
  sets: 'set_num,name,year,theme_id,num_parts\n10-1,House,2001,1,9\n20-1,"Two houses, and more",2002,1,20\n30-1,Book,2003,1,0\n',
  inventories: 'id,version,set_num\n1,1,10-1\n2,2,10-1\n3,1,20-1\n4,1,fig-1\n',
  inventory_parts: 'inventory_id,part_num,color_id,quantity,is_spare,img_url\n1,3001,4,3,False,\n1,3024,0,2,False,\n1,3024,0,1,True,\n'
    + '2,3001,4,99,False,\n3,3024pr1,4,5,False,\n3,lost,0,1,False,\n4,3626c,4,1,False,\n',
  inventory_minifigs: 'inventory_id,fig_num,quantity\n1,fig-1,2\n',
  inventory_sets: 'inventory_id,set_num,quantity\n3,10-1,2\n',
};

export const measure: Measure = (part) => (part === '3626c' ? null : [32, 16, 9.6]);
/** The print has the drawing of its plate, and the head has none. */
export const drawingOf: DrawingOf = (part) => ({ 3001: 'brick', 3024: 'plate', '3024pr1': 'plate' })[part];
export const madeFiles = (files = FILES) => buildCatalogue((source) => files[source], measure, drawingOf).files;

/** `asked` receives the name of each file that is read. */
export function smallCatalogue(asked: string[] = []) {
  const files = new Map<string, object>([...madeFiles(), ['pictures-0.json.gz', ['UExBVEU=', 'QlJJQ0s=']]]);
  const readFile: ReadFile = async (name) => {
    asked.push(name);
    return new Uint8Array(gzipSync(JSON.stringify(files.get(name))));
  };
  return openCatalogue(readFile);
}
